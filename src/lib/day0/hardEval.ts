import { groqAudioCostUsd, STEPS, TRANSCRIBERS, VOXTRAL_USD_PER_AUDIO_SECOND } from "../ai/models";
import { readWav, secondsOf } from "../audio/wav";
import { CANDIDATES, compare, hear, openSession, percent, withGuard, type AudioEval, type Comparison } from "./audioEval";
import { ALL_BARS, CONDITIONS, HARD_IDS, hardQuotes, hardTurns, partsOf, quotesFound } from "./hardSet";

// PQ-42: both transcription candidates on the 12 hard recordings (docs/rounds/PQ-42.md), through the product's own routes and the same guard as
// PQ-29's run. It measures who each word was given to and how many of the key quotes the product would find, and holds each candidate to the bars
// of the round file: a bar for each condition, and one for all 12 together. The recordings are made by `npm run recordings -- --hard`.

export const HARD_MAX_CALLS = 60;
export const HARD_MAX_USD = 0.3;
const LIVE = "PINQUOTE_LIVE_GO=yes npm run eval -- --audio-hard";
/** For rounding: 0.8 reached as 79.99999999999999 still reaches 0.8. */
const EPSILON = 1e-9;

export type HardRow = { candidate: string; id: string; result: Comparison | null; found: number; total: number; seconds: number; cost: number; unknown: number };

/** The verdict on each candidate: pass only when every condition reaches its bar, the 12 together reach theirs, and every recording was done. */
export function judge(candidates: readonly string[], rows: readonly HardRow[]): { candidate: string; pass: boolean; line: string }[] {
  return candidates.map((candidate) => {
    const own = rows.filter((r) => r.candidate === candidate);
    const done = own.filter((r) => r.result !== null);
    // Speakers by words, quotes by quotes: the share of the words heard that went to the right side, and of the key quotes that were found.
    const pooled = (of: HardRow[]) => {
      const words = of.reduce((sum, r) => sum + r.result!.words, 0);
      const total = of.reduce((sum, r) => sum + r.total, 0);
      return { speakers: words === 0 ? 0 : of.reduce((sum, r) => sum + r.result!.speakers * r.result!.words, 0) / words, quotes: total === 0 ? 0 : of.reduce((sum, r) => sum + r.found, 0) / total };
    };
    const below: string[] = [];
    for (const condition of CONDITIONS) {
      const share = pooled(done.filter((r) => partsOf(r.id).condition.id === condition.id));
      const parts = [share.speakers + EPSILON < condition.speakers && `speakers ${percent(share.speakers)}, bar ${percent(condition.speakers)}`, share.quotes + EPSILON < condition.quotes && `quotes ${percent(share.quotes)}, bar ${percent(condition.quotes)}`].filter(Boolean);
      if (done.some((r) => partsOf(r.id).condition.id === condition.id) && parts.length > 0) below.push(`${condition.id} (${parts.join("; ")})`);
    }
    const whole = pooled(done);
    const wholeParts = [whole.speakers + EPSILON < ALL_BARS.speakers && `speakers ${percent(whole.speakers)} under ${percent(ALL_BARS.speakers)}`, whole.quotes + EPSILON < ALL_BARS.quotes && `quotes ${percent(whole.quotes)} under ${percent(ALL_BARS.quotes)}`].filter(Boolean);
    if (wholeParts.length > 0) below.push(`whole (${wholeParts.join("; ")})`);
    const pass = done.length === HARD_IDS.length && own.length === HARD_IDS.length && below.length === 0;
    const line = `${pass ? "PASS" : "FAIL"}  ${candidate}: ${done.length} of ${own.length} recordings done; the 12 together: speakers right ${percent(whole.speakers)} (bar ${percent(ALL_BARS.speakers)}), key quotes found ${percent(whole.quotes)} (bar ${percent(ALL_BARS.quotes)}); $${own.reduce((sum, r) => sum + r.cost, 0).toFixed(4)}, ${own.reduce((sum, r) => sum + r.seconds, 0).toFixed(0)} seconds${below.length > 0 ? `; below: ${below.join(", ")}` : ""}`;
    return { candidate, pass, line };
  });
}

export async function hardAudioEval({ dry, env, loadSettings, say, send, read, keep }: AudioEval): Promise<number> {
  // Read before any settings file, so that a file cannot switch the live run on.
  const go = env.PINQUOTE_LIVE_GO === "yes";
  say(`PQ-42 hard recordings ${dry ? "(dry run: made-up answers, nothing is sent)" : "(live)"}`);

  const recordings: { id: string; samples: Int16Array }[] = [];
  for (const id of HARD_IDS) {
    const bytes = read(id);
    const samples = bytes && readWav(bytes);
    if (!samples) {
      say(`Nothing was sent: the recording ${id} is missing. Make the recordings first: npm run recordings -- --hard`);
      return 1;
    }
    recordings.push({ id, samples });
  }
  const seconds = recordings.reduce((sum, r) => sum + secondsOf(r.samples.length), 0);
  // What the sound alone costs: Whisper and Voxtral are billed by the second. The models that read the words and mark who spoke add a little more.
  const audioAlone = groqAudioCostUsd(seconds) + seconds * VOXTRAL_USD_PER_AUDIO_SECOND;
  say(`${recordings.length} recordings (2 scripts in ${CONDITIONS.length} conditions), ${(seconds / 60).toFixed(1)} minutes; candidates: ${CANDIDATES.map((c) => `${c} (${TRANSCRIBERS[c].model}${TRANSCRIBERS[c].labels ? ` + ${STEPS.label.model}` : ""})`).join(", ")}`);
  say(`audio alone costs about $${audioAlone.toFixed(3)} for both candidates; the models that read the words and mark who spoke add a little`);
  say(`at most ${HARD_MAX_CALLS} requests and $${HARD_MAX_USD.toFixed(2)}: no request is sent whose worst case could pass the limit; a few minutes`);
  if (!dry && (env.CI || !go)) {
    say(`Nothing was sent. A real run needs PINQUOTE_LIVE_GO=yes, typed by the owner, and never runs in CI. The command: ${LIVE}`);
    return 1;
  }
  if (dry) say(`The live run, typed by the owner: ${LIVE}`);

  const session = openSession({ dry, env, loadSettings, say, send }, { calls: HARD_MAX_CALLS, usd: HARD_MAX_USD });
  const { lines, guarded } = session;
  const rows: HardRow[] = [];

  await withGuard(session, async () => {
    for (const candidate of CANDIDATES) {
      for (const { id, samples } of recordings) {
        const { units, seconds: took, cost, unknown } = await hear(session, candidate, samples);
        const quotes = hardQuotes(id);
        rows.push({ candidate, id, result: units ? compare(hardTurns(id), units) : null, found: units ? quotesFound(units, quotes).found : 0, total: quotes.length, seconds: took, cost, unknown });
      }
    }
  });

  const table = [
    "| Candidate | Recording | Words | Word accuracy | Speakers right | Key quotes found | Seconds | Cost, US$ |",
    "|---|---|---|---|---|---|---|---|",
    ...rows.map((r) => `| ${r.candidate} | ${r.id} | ${r.result?.words ?? "-"} | ${r.result ? percent(r.result.accuracy) : "failed"} | ${r.result ? percent(r.result.speakers) : "failed"} | ${r.result ? `${r.found} of ${r.total}` : "failed"} | ${r.seconds.toFixed(0)} | ${r.cost.toFixed(4)}${r.unknown ? ` + ${r.unknown} unknown` : ""} |`),
  ];
  const verdicts = judge(CANDIDATES, rows);
  const tokens = lines.map((line) => / tokens=(\d+)\+(\d+)=/.exec(line)).filter((match) => match !== null);
  const counted = (i: number) => tokens.reduce((sum, match) => sum + Number(match[i]), 0);
  const total = `requests ${guarded.spent.calls} of at most ${HARD_MAX_CALLS}; tokens ${counted(1)} in, ${counted(2)} out (Whisper is billed by the second, not by token); time ${rows.reduce((sum, r) => sum + r.seconds, 0).toFixed(0)} seconds; cost as logged $${rows.reduce((sum, r) => sum + r.cost, 0).toFixed(4)} (worst case allowed for what was sent: $${guarded.spent.worstUsd.toFixed(4)})`;
  say("");
  for (const line of [...table, "", ...verdicts.map((v) => v.line), total]) say(line);
  if (!dry) {
    keep(
      [
        "# PQ-42: the two transcription candidates on the hard recordings",
        "",
        `Written by \`npm run eval -- --audio-hard\` on ${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC. Two invented calls read by Kokoro voices (American and British) and made hard by code of ours: a cafe, a phone line, crosstalk, a quiet customer. Bars: docs/rounds/PQ-42.md. They say little about real people's voices, other accents, or real rooms.`,
        "",
        ...table,
        "",
        ...verdicts.map((v) => `- ${v.line}`),
        `- ${total}`,
        "",
      ].join("\n"),
    );
  }
  return rows.every((r) => r.result !== null) ? 0 : 1;
}
