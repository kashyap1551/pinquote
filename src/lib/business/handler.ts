import { z } from "zod";
import type { GroqClient } from "../ai/groq";
import { answer, door, aiFailed, readBody, refuse, takeRun, type Counter, type Deps } from "../live/handler";
import { MAX_LINES } from "../live/limits";
import { MAX_CHARACTERS, sizeOf } from "../transcript/gate";
import type { Line } from "../transcript/parse";
import { redactText } from "../transcript/redact";
import { MOMENTS_SYSTEM, momentsUser, PROBLEMS_SYSTEM } from "../ai/businessPrompts";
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
    id,
    type,
    result: z.enum(["won", "lost", "open", ""]),
    lines: z.array(z.object({ role: z.enum(["customer", "interviewer"]), text: z.string().max(MAX_CHARACTERS) })).min(2).max(MAX_LINES),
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

const clean = (text: string) => redactText(text.replace(/[\r\n\p{Zl}\p{Zp}]+/gu, " ").trim()).text;

type Chat = GroqClient["chat"];
/** `tries`: what visitors without a code have used today (PQ-64). */
type BusinessDeps = Deps & { tries?: Tries };
const triesHere = noTries();

/** The way to the AI for this caller, or a refusal. Someone without a code gets one that is counted, and paid from the day's dollars. */
function chatFor(request: Request, deps: BusinessDeps, open: { env: Record<string, string | undefined>; provider: () => { chat: unknown } }, kind: "moments" | "problems", worstUsd: number): Chat | Response {
  const chat = () => open.provider().chat as Chat;
  if (!isTry(request, open.env)) return allowed(open.env, deps) ? chat() : refuse(429, "daily_cap");
  const taken = takeTry(deps.tries ?? triesHere, visitorOf(request), kind, worstUsd, open.env, deps.now?.() ?? new Date());
  if (typeof taken === "string") return refuse(429, taken);
  if (!allowed(open.env, deps)) {
    taken.settle(0);
    return refuse(429, "daily_cap");
  }
  // An answer that failed says no cost: its worst stays counted.
  return (async (asked: Parameters<Chat>[0]) => {
    const answered = await chat()(asked);
    taken.settle(answered.log.costUsd);
    return answered;
  }) as Chat;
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
  if (sizeOf(lines) > MAX_CHARACTERS || new Set(lines.map((line) => line.role)).size < 2) return refuse(400, "conversation");
  const known = { ...conversation, date: "", customer: "", person: "", lines };
  const chat = chatFor(request, deps, open, "moments", worstTryUsd("moments", MOMENTS_SYSTEM, momentsUser(business, known)));
  if (chat instanceof Response) return chat;
  try {
    // Only what stands in the lines comes back. The browser checks it once more, and hides the names of our people.
    return answer(200, await readMoments(business, known, [], chat));
  } catch (error) {
    return aiFailed(open.log, error);
  }
}

export async function handleGroup(request: Request, deps: BusinessDeps = {}): Promise<Response> {
  const open = door(request, deps, ["problems"], isTry(request, deps.env ?? process.env));
  if (open instanceof Response) return open;
  const body = await readBody(request, MAX_BODY, groupSchema);
  if (typeof body === "number") return refuse(body, "conversation");
  const { moments } = body.data;
  const business = redactText(body.data.business).text;
  if (new Set(moments.map((m) => m.id)).size < moments.length) return refuse(400, "conversation");
  const chat = chatFor(request, deps, open, "problems", worstTryUsd("problems", PROBLEMS_SYSTEM, JSON.stringify(body.data)));
  if (chat instanceof Response) return chat;
  try {
    const known = moments.map((m) => ({ ...m, conversation: m.id, quote: "", lines: [], severity: "low" as const }));
    return answer(200, { groups: await groupMoments(business, known, new Map(moments.map((m) => [m.id, m.type])), [], chat) });
  } catch (error) {
    return aiFailed(open.log, error);
  }
}

