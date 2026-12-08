import { createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { LIVE } from "../../app/wording";
import { AiError } from "../ai/groq";
import { createOpenRouterClient } from "../ai/openrouter";
import { optionalSetting } from "../config";
import { checkTranscript, MAX_CHARACTERS, REFUSALS } from "../transcript/gate";
import type { Transcript } from "../transcript/parse";
import { CODE_HEADER, MAX_CALLS, MAX_LINES } from "./limits";
import { readLive, type Provider } from "./pipeline";

// Live mode's one door. In order: the switch, the settings, the access code, the limits and the input gate, the daily cap; only then does
// anything go to the AI. Nothing is kept. No answer and no log line here ever holds a word of a call, a name, the code or a key.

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

const answer = (status: number, body: object) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const refuse = (status: number, error: LiveError, more: object = {}) => answer(status, { error, message: LIVE.errors[error], ...more });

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

export async function handleLive(request: Request, deps: Deps = {}): Promise<Response> {
  const env = deps.env ?? process.env;
  const log = deps.log ?? ((line: string) => console.log(line));

  // Off unless switched on: removing the switch stops every run.
  if (optionalSetting("LIVE_MODE", env) !== "on") return refuse(503, "off");
  const code = optionalSetting("ACCESS_CODE", env);
  const apiKey = optionalSetting("OPENROUTER_API_KEY", env);
  if (!code || code.length < MIN_CODE_LENGTH || !apiKey) return refuse(503, "not_set_up");
  if (!sameCode(request.headers.get(CODE_HEADER) ?? "", code)) return refuse(401, "access_code");

  let transcripts: Transcript[];
  try {
    const text = await request.text();
    if (text.length > MAX_BODY_CHARACTERS) return refuse(413, "limits");
    const body = bodySchema.safeParse(JSON.parse(text));
    if (!body.success) return refuse(400, "limits");
    transcripts = body.data.calls.map(transcriptOf);
  } catch {
    // The error would quote the body: it is not looked at.
    return refuse(400, "limits");
  }
  for (const [i, transcript] of transcripts.entries()) {
    if (!transcript.speakers.includes(transcript.customer!)) return refuse(400, "limits");
    const gate = checkTranscript(transcript);
    if (!gate.ok) return refuse(400, "gate", { call: i + 1, reason: gate.reason, message: REFUSALS[gate.reason] });
  }

  const cap = Number(optionalSetting("LIVE_DAILY_CAP", env) ?? DEFAULT_DAILY_CAP);
  const counter = deps.counter ?? memory;
  const today = (deps.now?.() ?? new Date()).toISOString().slice(0, 10);
  if (counter.day !== today) Object.assign(counter, { day: today, runs: 0 });
  // A cap that cannot be read allows nothing.
  if (!(counter.runs < cap)) return refuse(429, "daily_cap");
  counter.runs++;

  try {
    const provider = deps.provider?.(apiKey) ?? createOpenRouterClient({ apiKey, onLog: log });
    return answer(200, await readLive(transcripts, provider));
  } catch (error) {
    // The kind of failure only: a message from the service could repeat what was sent.
    log(`live outcome=failed kind=${error instanceof AiError ? error.kind : "unexpected"}`);
    return refuse(502, "failed");
  }
}
