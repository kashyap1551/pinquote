import { createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { LIVE } from "../../app/wording";
import { AiError } from "../ai/groq";
import type { Step } from "../ai/models";
import { createProvider, pickProvider } from "../ai/provider";
import { optionalSetting } from "../config";
import { checkTranscript, MAX_CHARACTERS, REFUSALS } from "../transcript/gate";
import type { Transcript } from "../transcript/parse";
import { CODE_HEADER, MAX_CALLS, MAX_LINES } from "./limits";
import { readLive, type Provider } from "./pipeline";

// Live mode's door. In order: the switch, the settings, the access code, the limits and the input gate, the daily cap; only then does
// anything go to the AI. Nothing is kept. No answer and no log line here ever holds a word of a call, a name, the code or a key.
// "Ask your customers" (lib/ask/handler.ts) comes in through the same door.

export const MIN_CODE_LENGTH = 16;
export const DEFAULT_DAILY_CAP = 20;
/** Room for the most the other limits allow, with the JSON around each line. */
const MAX_BODY_CHARACTERS = 3_000_000;

export type LiveError = keyof typeof LIVE.errors;

const name = z.string().min(1).max(200);
const bodySchema = z.object({
  calls: z
    .array(z.object({ customer: name, lines: z.array(z.object({ speaker: name, text: z.string().max(MAX_CHARACTERS) })).min(1).max(MAX_LINES) }))
    .min(1)
    .max(MAX_CALLS),
});

/** Runs counted for one day. shortcut: kept in this server's memory, so a restart or a second instance starts at zero; the OpenRouter key's credit limit is the real ceiling, so keep it in a store once the site is online and has traffic. */
export type Counter = { day: string; runs: number };
const memory: Counter = { day: "", runs: 0 };

export type Deps = {
  env?: Record<string, string | undefined>;
  provider?: (apiKey: string) => Provider;
  now?: () => Date;
  counter?: Counter;
  log?: (line: string) => void;
};

export const answer = (status: number, body: object) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
export const refuse = (status: number, error: LiveError, more: object = {}) => answer(status, { error, message: LIVE.errors[error], ...more });

/** Compared as hashes, so that neither the time taken nor an unequal length says anything about the code. */
const sameCode = (a: string, b: string) => timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

/** A call as the browser sent it. A line stays one line, so that no line of a prompt can be made up inside another. */
function transcriptOf(call: z.infer<typeof bodySchema>["calls"][number]): Transcript {
  const oneLine = (text: string) => text.replace(/[\r\n\p{Zl}\p{Zp}]+/gu, " ").trim();
  const customer = oneLine(call.customer);
  const lines = call.lines.map((line, i) => {
    const speaker = oneLine(line.speaker);
    return { id: `L${i + 1}`, speaker, role: speaker === customer ? ("customer" as const) : ("interviewer" as const), text: oneLine(line.text) };
  });
  return { format: "text", lines, speakers: [...new Set(lines.map((line) => line.speaker))], customer, warnings: [] };
}

/** The switch, the settings for the AI steps this route takes, and the access code, unless the route lets this caller in `withoutCode`. A Response is a refusal; otherwise the caller is in. */
export function door(request: Request, deps: Deps, steps: readonly Step[], withoutCode = false) {
  const env = deps.env ?? process.env;
  const log = deps.log ?? ((line: string) => console.log(line));

  // Off unless switched on: removing the switch stops every run.
  if (optionalSetting("LIVE_MODE", env) !== "on") return refuse(503, "off");
  const code = optionalSetting("ACCESS_CODE", env);
  const picked = pickProvider(steps, env);
  // The server's log says which setting is wrong; the visitor is told only that live mode is not set up.
  if (typeof picked === "string") log(picked);
  if (!code || code.length < MIN_CODE_LENGTH || typeof picked === "string") return refuse(503, "not_set_up");
  if (!withoutCode && !sameCode(request.headers.get(CODE_HEADER) ?? "", code)) return refuse(401, "access_code");
  return { env, log, provider: (): Provider => deps.provider?.(picked[steps[0]]!.apiKey) ?? createProvider(picked, env, log) };
}

/** The body, held to its size and shape. A number is the status to refuse it with. */
export async function readBody<T>(request: Request, max: number, schema: z.ZodType<T>): Promise<{ data: T } | 400 | 413> {
  try {
    const text = await request.text();
    if (text.length > max) return 413;
    const body = schema.safeParse(JSON.parse(text));
    return body.success ? { data: body.data } : 400;
  } catch {
    // The error would quote the body: it is not looked at.
    return 400;
  }
}

/** Counts one more of today's runs, or says there is none left. A cap that cannot be read allows nothing. `perRun`: the requests one run is made of. */
export function takeRun(env: Record<string, string | undefined>, counter: Counter, now: Date, perRun = 1): boolean {
  const cap = Number(optionalSetting("LIVE_DAILY_CAP", env) ?? DEFAULT_DAILY_CAP);
  const today = now.toISOString().slice(0, 10);
  if (counter.day !== today) Object.assign(counter, { day: today, runs: 0 });
  if (!(counter.runs < cap * perRun)) return false;
  counter.runs++;
  return true;
}

/** The kind of failure only: a message from the service could repeat what was sent. */
export function aiFailed(log: (line: string) => void, error: unknown): Response {
  log(`live outcome=failed kind=${error instanceof AiError ? error.kind : "unexpected"}`);
  // The day's cap on AI calls: every next request would end the same way.
  return error instanceof AiError && error.kind === "cap" ? refuse(429, "daily_cap") : refuse(502, "failed");
}

export async function handleLive(request: Request, deps: Deps = {}): Promise<Response> {
  const open = door(request, deps, ["extract", "group"]);
  if (open instanceof Response) return open;

  const body = await readBody(request, MAX_BODY_CHARACTERS, bodySchema);
  if (typeof body === "number") return refuse(body, "limits");
  const transcripts = body.data.calls.map(transcriptOf);
  for (const [i, transcript] of transcripts.entries()) {
    if (!transcript.speakers.includes(transcript.customer!)) return refuse(400, "limits");
    const gate = checkTranscript(transcript);
    if (!gate.ok) return refuse(400, "gate", { call: i + 1, reason: gate.reason, message: REFUSALS[gate.reason] });
  }

  if (!takeRun(open.env, deps.counter ?? memory, deps.now?.() ?? new Date())) return refuse(429, "daily_cap");

  try {
    const result = await readLive(transcripts, open.provider());
    const dropped = result.calls.reduce((sum, call) => sum + call.dropped, 0);
    // The page says so to the visitor; the log says so to whoever runs the server, in counts only.
    if (result.themes.length === 0 && result.ungrouped.length + dropped > 0) open.log(`live outcome=no_theme findings=${result.ungrouped.length} dropped=${dropped}`);
    return answer(200, result);
  } catch (error) {
    return aiFailed(open.log, error);
  }
}
