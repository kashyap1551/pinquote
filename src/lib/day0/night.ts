import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { ANTHROPIC_URL } from "../ai/anthropic";
import { AiError, type ChatRequest, type CallLog } from "../ai/groq";
import { CLAUDE_PRICES, claudeCostUsd, OPENROUTER_CEILING_PER_MILLION_USD as CEILING, VOXTRAL_USD_PER_AUDIO_SECOND, type ClaudeModel, type ClaudeUsage } from "../ai/models";
import { OPENROUTER_URL } from "../ai/openrouter";
import { promptSize } from "../ai/claude";
import { SAMPLE_RATE } from "../audio/wav";

// The night's money (PQ-59): one ledger for every paid request, held where a request leaves. Nothing is sent that could pass 95% of the
// amount in PINQUOTE_NIGHT_USD, which only the owner sets. Every answer is saved, so that nothing is paid twice.

export const NIGHT_DIR = join("day0", "raw", "night");
export const SHARE = 0.95;
/** Paid runs allowed on round 1 (the plan). */
export const MAX_ROUND_1_RUNS = 8;

export type Ledger = {
  requests: { at: string; url: "anthropic" | "openrouter"; model: string; usd: number; known: boolean }[];
  round1Runs: string[];
  /** The instructions and the models of the final run, set when it starts. No other may run on all 60 after that. */
  frozen?: string;
  /** PQ-68: how often the test of the four companies was started, and what its first complete result was, with the rules that scored it. */
  starts?: number;
  first?: { day: string; rules: string; result: string };
};

function writeJson(path: string, value: unknown): void {
  writeFileSync(`${path}.tmp`, JSON.stringify(value, null, 2));
  renameSync(`${path}.tmp`, path);
}

/** The amount, read from the shell before any settings file is. Not a number, or not more than zero: null, and nothing is sent. */
export function nightLimit(env: Record<string, string | undefined>): number | null {
  const usd = Number(env.PINQUOTE_NIGHT_USD?.trim() || NaN);
  return Number.isFinite(usd) && usd > 0 ? usd : null;
}

/** One process at a time: two would each count only their own requests. A lock whose process is gone is taken over. */
function lock(path: string): void {
  const holder = existsSync(path) ? Number(readFileSync(path, "utf8")) : 0;
  if (holder && holder !== process.pid) {
    let alive = true;
    try {
      process.kill(holder, 0);
    } catch (error) {
      alive = (error as NodeJS.ErrnoException).code === "EPERM";
    }
    if (alive) throw new Error("Nothing was sent: another paid run is using the night's ledger. Wait until it ends.");
    rmSync(path, { force: true });
  }
  // "wx" fails when another process was quicker.
  if (holder !== process.pid) writeFileSync(path, String(process.pid), { flag: "wx" });
}

export function openLedger(folder = NIGHT_DIR) {
  mkdirSync(folder, { recursive: true });
  const path = join(folder, "ledger.json");
  lock(join(folder, "ledger.lock"));
  const data: Ledger = existsSync(path) ? (JSON.parse(readFileSync(path, "utf8")) as Ledger) : { requests: [], round1Runs: [] };
  return {
    data,
    save: () => writeJson(path, data),
    spent: () => data.requests.reduce((sum, r) => sum + r.usd, 0),
  };
}

export type NightLedger = ReturnType<typeof openLedger>;

type Body = { model: string; max_tokens: number; system?: unknown; messages: unknown };

/** The most one request could cost, or null for an address the night does not use. */
export function worstUsd(url: string, body: Body): number | null {
  let sound = 0;
  const text = JSON.stringify([body.system, body.messages], (key, value) => {
    if (key !== "input_audio") return value;
    sound += Math.max(0, ((value as { data: string }).data.length * 3) / 4 - 44) / 2 / SAMPLE_RATE;
    return undefined;
  });
  const claude = CLAUDE_PRICES[body.model as ClaudeModel];
  const price = url === `${ANTHROPIC_URL}/v1/messages` && claude ? { input: claude.cacheWrite, output: claude.output } : url === OPENROUTER_URL ? { input: CEILING.prompt, output: CEILING.completion } : null;
  return price && sound * VOXTRAL_USD_PER_AUDIO_SECOND + (promptSize(text, "") * price.input + body.max_tokens * price.output) / 1_000_000;
}

/** A fetch that counts what each request really cost and refuses the one that could pass the limit. Retries go through it too. */
export function nightFetch(send: typeof fetch, ledger: NightLedger, limitUsd: number): typeof fetch {
  return async (input, init) => {
    const url = String(input instanceof Request ? input.url : input);
    const body = JSON.parse(String(init?.body)) as Body;
    const worst = worstUsd(url, body);
    if (worst === null) throw new AiError("refused", "A request to an address or a model that the night does not use was not sent.");
    if (!(ledger.spent() + worst <= limitUsd * SHARE)) throw new AiError("cap", `Not sent: the night could pass ${SHARE * 100}% of $${limitUsd}.`);
    // Written down before it leaves, at its worst cost, so that a run that is killed has counted it. It stays so without an answer that says the cost.
    const entry: Ledger["requests"][number] = { at: new Date().toISOString(), url: url === OPENROUTER_URL ? "openrouter" : "anthropic", model: body.model, usd: worst, known: false };
    ledger.data.requests.push(entry);
    ledger.save();
    try {
      const response = await send(input, init);
      const answer = (await response.clone().json().catch(() => null)) as { usage?: ClaudeUsage & { cost?: number } } | null;
      const cost = url === OPENROUTER_URL ? answer?.usage?.cost : answer?.usage ? claudeCostUsd(body.model as ClaudeModel, answer.usage) : undefined;
      if (typeof cost === "number") Object.assign(entry, { usd: cost, known: true });
      else if (!response.ok) Object.assign(entry, { usd: 0, known: true });
      return response;
    } finally {
      ledger.save();
    }
  };
}

type Chat = <T>(request: ChatRequest<T>) => Promise<{ data: T; log: CallLog }>;

/** Answers kept as they come. The same request with the same settings in the same run is not asked again. `key`: the model, its settings and the run. */
export function savedChat(chat: Chat, key: string, folder = NIGHT_DIR): Chat {
  return async (request) => {
    const path = join(folder, `answer-${createHash("sha256").update([key, request.step, request.system, request.user].join("\0")).digest("hex").slice(0, 20)}.json`);
    if (existsSync(path)) {
      const saved = JSON.parse(readFileSync(path, "utf8")) as { data: unknown; log: CallLog };
      return { data: request.schema.parse(saved.data), log: { ...saved.log, requests: 0 } };
    }
    const answer = await chat(request);
    writeJson(path, { key, step: request.step, ...answer });
    return answer;
  };
}
