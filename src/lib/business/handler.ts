import { z } from "zod";
import { AiError, type GroqClient } from "../ai/groq";
import { answer, door, aiFailed, readBody, refuse, takeRun, type Counter, type Deps } from "../live/handler";
import { MAX_LINES } from "../live/limits";
import { MAX_CHARACTERS, sizeOf } from "../transcript/gate";
import type { Line } from "../transcript/parse";
import { redactText } from "../transcript/redact";
import { MOMENTS_SYSTEM, momentsUser, PROBLEMS_SYSTEM, problemsUser } from "../ai/businessPrompts";
import { groupMoments, readMoments } from "./analyse";
import { MAX_FILES } from "./conversation";
import { MAX_DESCRIPTION, MAX_MOMENTS, MAX_SUMMARY } from "./limits";
import { isTry, noTries, takeTry, visitorOf, worstTryUsd, type Tries } from "./openTry";
import { MOMENT_KINDS } from "./types";

// The two requests of the business report (PQ-60), through live mode's door: one conversation in, its moments out; then all the moments in,
// their groups out. Nothing is kept. The browser is asked for no name: who our people are and which customer it is never comes here.

/** Room for the most one conversation may hold, with the JSON around each line, and the description. */
const MAX_BODY = 1_000_000;

const id = z.string().regex(/^[\w-]{1,20}$/);
const description = z.string().trim().min(1).max(MAX_DESCRIPTION);
const type = z.enum(["sales", "service"]);

const readSchema = z.object({
  business: description,
  conversation: z.object({
    // It stands in the log, so it can only be the page's own number for a conversation, or for a part of one: never a name.
    id: z.string().regex(/^c\d{1,15}(-\d{1,6})?$/),
    type,
    result: z.enum(["won", "lost", "open", ""]),
    // A review, or a message nobody answered: one side is all there is.
    alone: z.boolean().optional(),
    lines: z.array(z.object({ role: z.enum(["customer", "interviewer"]), text: z.string().max(MAX_CHARACTERS) })).min(1).max(MAX_LINES),
  }),
});

const groupSchema = z.object({
  business: description,
  moments: z.array(z.object({ id, kind: z.enum(MOMENT_KINDS), who: z.enum(["customer", "us"]), summary: z.string().min(1).max(MAX_SUMMARY), type })).min(1).max(MAX_MOMENTS),
});

/** shortcut: in this server's memory, as live mode's own count is (live/handler.ts). */
const memory: Counter = { day: "", runs: 0 };

/** A run of the daily cap is one report: each of its conversations, and the grouping. */
const allowed = (env: Record<string, string | undefined>, deps: Deps) => takeRun(env, deps.counter ?? memory, deps.now?.() ?? new Date(), MAX_FILES + 1);

const clean = (text: string) => redactText(text.replace(/[\r\n\v\f\u0085\p{Zl}\p{Zp}]+/gu, " ").trim()).text;

type Chat = GroqClient["chat"];
/** `tries`: what visitors without a code have used today (PQ-64). */
type BusinessDeps = Deps & { tries?: Tries };
const triesHere = noTries();

/** Does the `work` for this caller, or refuses. Someone without a code is counted, and paid from the day's dollars. */
async function withChat(request: Request, deps: BusinessDeps, open: { env: Record<string, string | undefined>; log: (line: string) => void; provider: () => { chat: unknown } }, kind: "moments" | "problems", worstUsd: number, work: (chat: Chat) => Promise<object>): Promise<Response> {
  const tries = deps.tries ?? triesHere;
  const taken = isTry(request, open.env) ? takeTry(tries, visitorOf(request), kind, worstUsd, open.env, deps.now?.() ?? new Date()) : null;
  // Numbers and kinds only, never a word of what was sent (docs/OPERATE.md).
  const turnedAway = (why: Parameters<typeof refuse>[1]) => {
    open.log(`business step=${kind} outcome=refused kind=${why}`);
    return refuse(429, why);
  };
  if (typeof taken === "string") return turnedAway(taken);
  if (!allowed(open.env, taken ? { ...deps, counter: tries.runs } : deps)) {
    taken?.giveBack();
    return turnedAway("daily_cap");
  }
  // Null: nothing was sent. An answer that failed says no cost: its worst stays counted.
  let usd: number | null = null;
  const chat = (async (asked: Parameters<Chat>[0]) => {
    usd = worstUsd;
    try {
      const answered = await (open.provider().chat as Chat)(asked);
      usd = answered.log.costUsd;
      return answered;
    } catch (error) {
      if (error instanceof AiError && error.requests === 0) usd = null;
      throw error;
    }
  }) as Chat;
  try {
    return answer(200, await work(chat));
  } catch (error) {
    return aiFailed(open.log, error);
  } finally {
    if (usd !== null) taken?.settle(usd);
    else if (taken) {
      taken.giveBack();
      tries.runs.runs = Math.max(0, tries.runs.runs - 1);
    }
  }
}

export async function handleRead(request: Request, deps: BusinessDeps = {}): Promise<Response> {
  const open = door(request, deps, ["moments"], isTry(request, deps.env ?? process.env));
  if (open instanceof Response) return open;
  const body = await readBody(request, MAX_BODY, readSchema);
  if (typeof body === "number") return refuse(body, "conversation");
  const { conversation } = body.data;
  const business = redactText(body.data.business).text;
  // A line stays one line, so that no line of a prompt can be made up inside another. The browser has removed addresses and numbers already.
  const lines = conversation.lines.map(({ role, text }, i): Line => ({ id: `L${i + 1}`, speaker: role, role, text: clean(text) }));
  const oneSided = lines.length < 2 || new Set(lines.map((line) => line.role)).size < 2;
  if (sizeOf(lines) > MAX_CHARACTERS || (oneSided && !conversation.alone)) return refuse(400, "conversation");
  const known = { ...conversation, date: "", customer: "", person: "", lines };
  // Only what stands in the lines comes back. The browser checks it once more, and hides the names of our people.
  return withChat(request, deps, open, "moments", worstTryUsd("moments", MOMENTS_SYSTEM, momentsUser(business, known)), async (chat) => {
    const read = await readMoments(business, known, [], chat);
    open.log(`business step=moments kept=${read.moments.length} dropped=${read.dropped}`);
    return read;
  });
}

export async function handleGroup(request: Request, deps: BusinessDeps = {}): Promise<Response> {
  const open = door(request, deps, ["problems"], isTry(request, deps.env ?? process.env));
  if (open instanceof Response) return open;
  const body = await readBody(request, MAX_BODY, groupSchema);
  if (typeof body === "number") return refuse(body, "conversation");
  const { moments } = body.data;
  const business = redactText(body.data.business).text;
  if (new Set(moments.map((m) => m.id)).size < moments.length) return refuse(400, "conversation");
  const known = moments.map((m) => ({ ...m, conversation: m.id, quote: "", lines: [], severity: "low" as const }));
  return withChat(request, deps, open, "problems", worstTryUsd("problems", PROBLEMS_SYSTEM, problemsUser(business, moments)), async (chat) => ({ groups: await groupMoments(business, known, new Map(moments.map((m) => [m.id, m.type])), [], chat) }));
}

