import { ANTHROPIC_URL } from "../ai/anthropic";
import { estimateTokens } from "../ai/groq";
import { CLAUDE_PRICES, groqAudioCostUsd, OPENROUTER_CEILING_PER_MILLION_USD as CEILING, STEPS, TRANSCRIBERS, VOXTRAL_USD_PER_AUDIO_SECOND, type ClaudeModel, type TranscriberName } from "../ai/models";
import { OPENROUTER_URL } from "../ai/openrouter";
import { GROQ_AUDIO_URL } from "../ai/transcribe";
import { handleSpeakers, handleTranscribe, type AudioDeps } from "../audio/handler";
import type { Marked, Unit } from "../audio/units";
import { cutPieces, encodeWav, readWav, SAMPLE_RATE, secondsOf } from "../audio/wav";
import { requireSetting } from "../config";
import { CODE_HEADER, CONSENT_HEADER, PIECE_SECONDS } from "../live/limits";
import { parseTranscript } from "../transcript/parse";
import { readFixtures } from "./key";

// PQ-29, Phase B: both transcription candidates on three recordings made from invented calls, through the product's own routes. It
// measures the words against the call's transcript, who each word was given to, the cost and the time. The limit on spending is held
// where a request leaves: none whose worst case could take the run past $0.30.

/** The calls the recordings are made from (scripts/makeRecordings.ts). */
export const RECORDED = ["C1", "C2", "C3"] as const;
export const RECORDINGS_DIR = "recordings";
export const AUDIO_MAX_USD = 0.3;
export const AUDIO_MAX_CALLS = 45;
export const BARS = { words: 0.9, speakers: 0.9 } as const;

const MESSAGES_URL = `${ANTHROPIC_URL}/v1/messages`;

export type Turn = { speaker: string; text: string; role: Marked["role"] };

/** A fixture's turns, as they are read out. */
export function turnsOf(id: string): Turn[] {
  const call = readFixtures().calls.find((c) => c.id === id);
  if (!call) throw new Error(`There is no invented call ${id}.`);
  return parseTranscript(call.text, { customer: call.customer }).lines.map(({ speaker, text, role }) => ({ speaker, text, role }));
}

/** Words as they are compared: small letters, no punctuation, and "don't" as one word however its mark is written. */
export const words = (text: string): string[] => text.toLowerCase().replace(/['’]/g, "").match(/[\p{L}\p{N}]+/gu) ?? [];

export type Comparison = { words: number; accuracy: number; speakers: number };

/**
 * Word accuracy is one minus the word error rate: (changed + missing + added) over the words spoken. Speakers: of the words that were
 * heard at all (lined up with a written word, right or changed), the share given to the side that said them.
 */
export function compare(truth: readonly { text: string; role: Marked["role"] }[], heard: readonly Marked[]): Comparison {
  const spread = (list: readonly { text: string; role: Marked["role"] }[]) => list.flatMap(({ text, role }) => words(text).map((word) => ({ word, role })));
  const said = spread(truth);
  const got = spread(heard);
  // cost[i][j]: the fewest changes between the first i words said and the first j written.
  const cost = Array.from({ length: said.length + 1 }, (_, i) => {
    const row = new Int32Array(got.length + 1);
    row[0] = i;
    return row;
  });
  cost[0].forEach((_, j) => (cost[0][j] = j));
  for (let i = 1; i <= said.length; i++) {
    for (let j = 1; j <= got.length; j++) {
      cost[i][j] = Math.min(cost[i - 1][j - 1] + (said[i - 1].word === got[j - 1].word ? 0 : 1), cost[i - 1][j] + 1, cost[i][j - 1] + 1);
    }
  }
  let i = said.length;
  let j = got.length;
  let lined = 0;
  let right = 0;
  while (i > 0 && j > 0) {
    if (cost[i][j] === cost[i - 1][j - 1] + (said[i - 1].word === got[j - 1].word ? 0 : 1)) {
      lined++;
      if (said[i - 1].role === got[j - 1].role) right++;
      i--;
      j--;
    } else if (cost[i][j] === cost[i - 1][j] + 1) i--;
    else j--;
  }
  return { words: said.length, accuracy: said.length === 0 ? 0 : Math.max(0, 1 - cost[said.length][got.length] / said.length), speakers: lined === 0 ? 0 : right / lined };
}

/** The most one request could cost, or null for an address this run does not use. */
async function worstCase(url: string, init: RequestInit): Promise<number | null> {
  if (url === GROQ_AUDIO_URL) {
    const file = (init.body as FormData).get("file") as Blob;
    return groqAudioCostUsd((file.size - 44) / 2 / SAMPLE_RATE);
  }
  if (url !== OPENROUTER_URL && url !== MESSAGES_URL) return null;
  const body = JSON.parse(String(init.body)) as { model: string; max_tokens: number; messages: { content: unknown }[] };
  let sound = 0;
  const text = JSON.stringify(body, (key, value) => {
    if (key !== "input_audio") return value;
    sound += Math.max(0, ((value as { data: string }).data.length * 3) / 4 - 44) / 2 / SAMPLE_RATE;
    return undefined;
  });
  const claude = url === MESSAGES_URL ? CLAUDE_PRICES[body.model as ClaudeModel] : undefined;
  const price = claude ? { input: claude.cacheWrite, output: claude.output } : { input: CEILING.prompt, output: CEILING.completion };
  return sound * VOXTRAL_USD_PER_AUDIO_SECOND + (estimateTokens(text) * 1.35 * price.input + body.max_tokens * price.output) / 1_000_000;
}

/** A fetch that lets nothing past the limits. */
export function guard(send: typeof fetch, say: (line: string) => void, limits = { calls: AUDIO_MAX_CALLS, usd: AUDIO_MAX_USD }) {
  const spent = { calls: 0, worstUsd: 0 };
  const fetcher: typeof fetch = async (input, init) => {
    const refuse = (why: string): never => {
      say(`Not sent: ${why}.`);
      throw new Error(why);
    };
    const worst = await worstCase(String(input), init!);
    if (worst === null) return refuse("a request to an address this run does not use");
    if (spent.calls >= limits.calls) return refuse(`the run's limit of ${limits.calls} requests is used up`);
    if (!(spent.worstUsd + worst <= limits.usd)) return refuse(`the run could pass $${limits.usd.toFixed(2)}`);
    spent.calls++;
    spent.worstUsd += worst;
    return send(input, init);
  };
  return { fetcher, spent };
}

export type AudioEval = {
  dry: boolean;
  env: Record<string, string | undefined>;
  /** Reads the owner's settings file into `env`. Called only for a real run that has the go. */
  loadSettings: () => void;
  say: (line: string) => void;
  send: typeof fetch;
  /** A recording's bytes, or null when it has not been made. */
  read: (id: string) => Uint8Array | null;
  /** Keeps the results of a real run. */
  keep: (markdown: string) => void;
};

export const CANDIDATES = Object.keys(TRANSCRIBERS) as TranscriberName[];
export const percent = (share: number) => `${(share * 100).toFixed(1)}%`;

/** What a run holds while it is going: the settings it hands the product's routes, the guarded way out, and its log. */
export type Session = { settings: Record<string, string>; headers: Record<string, string>; guarded: ReturnType<typeof guard>; lines: string[]; log: (line: string) => void };

/**
 * Opens a run: reads the settings (a real run only), asks for every key before anything is sent, and puts the limits on the way out. The
 * kill switch is left out on purpose: each candidate is named by the run. (Shared with the hard recordings' run, PQ-42.)
 */
export function openSession({ dry, env, loadSettings, say, send }: Pick<AudioEval, "dry" | "env" | "loadSettings" | "say" | "send">, limits = { calls: AUDIO_MAX_CALLS, usd: AUDIO_MAX_USD }): Session {
  const code = "opened-inside-this-process";
  if (!dry) loadSettings();
  const key = (name: "GROQ_API_KEY" | "ANTHROPIC_API_KEY" | "OPENROUTER_API_KEY") => (dry ? "dry-run" : requireSetting(name, env));
  const settings = { LIVE_MODE: "on", ACCESS_CODE: code, GROQ_API_KEY: key("GROQ_API_KEY"), ANTHROPIC_API_KEY: key("ANTHROPIC_API_KEY"), OPENROUTER_API_KEY: key("OPENROUTER_API_KEY") };
  const lines: string[] = [];
  const log = (line: string) => {
    lines.push(line);
    say(line);
  };
  return { settings, headers: { [CODE_HEADER]: code, [CONSENT_HEADER]: "yes" }, guarded: guard(send, say, limits), lines, log };
}

/** One recording through one candidate, by the product's own routes: the heard units (null if any step failed), the time and the cost as logged. */
export async function hear(session: Session, candidate: TranscriberName, samples: Int16Array) {
  const { settings, headers, guarded, lines, log } = session;
  const deps: AudioDeps = { env: settings, transcriber: candidate, send: guarded.fetcher, counter: { day: "", runs: 0 }, audio: { day: "", seconds: 0 }, log };
  const from = lines.length;
  const started = Date.now();
  const post = async (handle: typeof handleTranscribe, path: string, body: BodyInit) => {
    const response = await handle(new Request(`http://localhost${path}`, { method: "POST", headers, body }), deps);
    return response.ok ? ((await response.json()) as { units: Unit[] }).units : null;
  };
  let units: Unit[] | null = [];
  for (const piece of cutPieces(samples, PIECE_SECONDS)) {
    const heard: Unit[] | null = await post(handleTranscribe, "/api/transcribe", encodeWav(piece));
    units = heard && units ? [...units, ...heard] : null;
    if (!units) break;
  }
  if (units && TRANSCRIBERS[candidate].labels) units = await post(handleSpeakers, "/api/speakers", JSON.stringify({ units: units.map((u) => u.text) }));
  const costs = lines.slice(from).map((line) => / cost=(\$[\d.]+|unknown)/.exec(line)?.[1]).filter((cost) => cost !== undefined);
  return {
    units: units?.every((u): u is Marked => u.role !== undefined) ? (units as Marked[]) : null,
    seconds: (Date.now() - started) / 1000,
    cost: costs.reduce((sum, c) => sum + (c === "unknown" ? 0 : Number(c.slice(1))), 0),
    unknown: costs.filter((c) => c === "unknown").length,
  };
}

/** Runs `work` with the guarded way out as the program's only one, so that nothing reaches past the limits by another door. */
export async function withGuard<T>(session: Session, work: () => Promise<T>): Promise<T> {
  const real = globalThis.fetch;
  globalThis.fetch = session.guarded.fetcher;
  try {
    return await work();
  } finally {
    globalThis.fetch = real;
  }
}

export async function audioEval({ dry, env, loadSettings, say, send, read, keep }: AudioEval): Promise<number> {
  // Read before any settings file, so that a file cannot switch the live run on.
  const go = env.PINQUOTE_LIVE_GO === "yes";
  say(`PQ-29 transcription comparison ${dry ? "(dry run: made-up answers, nothing is sent)" : "(live)"}`);

  const recordings: { id: string; samples: Int16Array }[] = [];
  for (const id of RECORDED) {
    const bytes = read(id);
    const samples = bytes && readWav(bytes);
    if (!samples) {
      say(`Nothing was sent: the recording of ${id} is missing. Make the recordings first: npm run recordings`);
      return 1;
    }
    recordings.push({ id, samples });
  }
  const seconds = recordings.reduce((sum, r) => sum + secondsOf(r.samples.length), 0);
  say(`${recordings.length} recordings, ${(seconds / 60).toFixed(1)} minutes; candidates: ${CANDIDATES.map((c) => `${c} (${TRANSCRIBERS[c].model}${TRANSCRIBERS[c].labels ? ` + ${STEPS.label.model}` : ""})`).join(", ")}`);
  say(`at most ${AUDIO_MAX_CALLS} requests and $${AUDIO_MAX_USD.toFixed(2)}; a few minutes`);
  if (!dry && (env.CI || !go)) {
    say("Nothing was sent. A real run needs PINQUOTE_LIVE_GO=yes, typed by the owner, and never runs in CI.");
    return 1;
  }

  const session = openSession({ dry, env, loadSettings, say, send });
  const { lines, guarded } = session;
  const rows: { candidate: TranscriberName; id: string; result: Comparison | null; seconds: number; cost: number; unknown: number }[] = [];

  await withGuard(session, async () => {
    for (const candidate of CANDIDATES) {
      for (const { id, samples } of recordings) {
        const { units, seconds, cost, unknown } = await hear(session, candidate, samples);
        rows.push({ candidate, id, result: units ? compare(turnsOf(id), units) : null, seconds, cost, unknown });
      }
    }
  });

  const table = [
    "| Candidate | Recording | Words | Word accuracy | Speakers right | Seconds | Cost, US$ |",
    "|---|---|---|---|---|---|---|",
    ...rows.map((r) => `| ${r.candidate} | ${r.id} | ${r.result?.words ?? "-"} | ${r.result ? percent(r.result.accuracy) : "failed"} | ${r.result ? percent(r.result.speakers) : "failed"} | ${r.seconds.toFixed(0)} | ${r.cost.toFixed(4)}${r.unknown ? ` + ${r.unknown} unknown` : ""} |`),
  ];
  const verdicts = CANDIDATES.map((candidate) => {
    const own = rows.filter((r) => r.candidate === candidate);
    const done = own.filter((r) => r.result !== null);
    const total = done.reduce((sum, r) => sum + r.result!.words, 0);
    const share = (of: (c: Comparison) => number) => (total === 0 ? 0 : done.reduce((sum, r) => sum + of(r.result!) * r.result!.words, 0) / total);
    const [accuracy, speakers] = [share((c) => c.accuracy), share((c) => c.speakers)];
    const pass = done.length === own.length && accuracy >= BARS.words && speakers >= BARS.speakers;
    return `${pass ? "PASS" : "FAIL"}  ${candidate}: word accuracy ${percent(accuracy)} (bar ${percent(BARS.words)}), speakers right ${percent(speakers)} (bar ${percent(BARS.speakers)}), $${own.reduce((sum, r) => sum + r.cost, 0).toFixed(4)}, ${own.reduce((sum, r) => sum + r.seconds, 0).toFixed(0)} seconds, ${done.length} of ${own.length} recordings done`;
  });
  const tokens = lines.map((line) => / tokens=(\d+)\+(\d+)=/.exec(line)).filter((match) => match !== null);
  const counted = (i: number) => tokens.reduce((sum, match) => sum + Number(match[i]), 0);
  const total = `requests ${guarded.spent.calls} of at most ${AUDIO_MAX_CALLS}; tokens ${counted(1)} in, ${counted(2)} out (Whisper is billed by the second, not by token); time ${rows.reduce((sum, r) => sum + r.seconds, 0).toFixed(0)} seconds; cost as logged $${rows.reduce((sum, r) => sum + r.cost, 0).toFixed(4)} (worst case allowed for what was sent: $${guarded.spent.worstUsd.toFixed(4)})`;
  say("");
  for (const line of [...table, "", ...verdicts, total]) say(line);
  if (!dry) {
    keep(
      [
        "# PQ-29: the two transcription candidates",
        "",
        `Written by \`npm run eval -- --audio\` on ${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC. Recordings made with macOS "say" from invented calls: clear computer voices, one at a time. They say nothing about noise, accents or people talking over each other.`,
        "",
        ...table,
        "",
        ...verdicts.map((v) => `- ${v}`),
        `- ${total}`,
        "",
      ].join("\n"),
    );
  }
  return rows.every((r) => r.result !== null) ? 0 : 1;
}
