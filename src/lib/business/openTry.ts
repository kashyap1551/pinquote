import { createHash, randomBytes } from "node:crypto";
import { promptSize } from "../ai/claude";
import { CLAUDE_LIMITS, CLAUDE_PRICES, STEPS, type ClaudeModel } from "../ai/models";
import { openTryIsOn, optionalSetting } from "../config";
import { CODE_HEADER } from "../live/limits";
import type { Counter } from "../live/handler";
import { TRY_CONVERSATIONS } from "./limits";

// A few conversations without an access code (PQ-64). Off unless the setting OPEN_TRY is exactly "on". Three limits, each held before anything is
// sent: conversations for each visitor, visitors a day, and dollars a day.
// shortcut: all of it is in this server's memory, so a restart or a second server starts at zero, and the dollar limit is not a hard one until
// the counts and the salt are in one store that every server shares. That must come before the switch is turned on (docs/rounds/PQ-64-report.md).

export const TRY_VISITORS = 20;
export const TRY_DAILY_USD = 0.5;
/** Each reading may be followed by a report, and no more. */
const KINDS = { moments: TRY_CONVERSATIONS, problems: TRY_CONVERSATIONS } as const;
type Kind = keyof typeof KINDS;

/** `runs`: held to the daily cap apart from the runs with a code, so that neither uses up the other's. */
export type Tries = { day: string; usd: number; visitors: Map<string, Record<Kind, number>>; runs: Counter };
export const noTries = (): Tries => ({ day: "", usd: 0, visitors: new Map(), runs: { day: "", runs: 0 } });

/** New with every start of the server and never written anywhere, so that nobody outside this server can turn a hash back into an address. */
const SALT = randomBytes(32);

/** Someone without a code, while the switch is on. A wrong code is still a wrong code. */
export const isTry = (request: Request, env: Record<string, string | undefined>): boolean => openTryIsOn(env) && !request.headers.get(CODE_HEADER);

/** The visitor, as a hash of the address the host puts in front. Without one, everybody is the same visitor: fewer tries, never more. */
export const visitorOf = (request: Request): string =>
  createHash("sha256")
    .update(SALT)
    .update(request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown")
    .digest("base64url");

/** The most one request can cost: its prompt and the longest answer, twice, because an answer that can't be used is asked for once more. */
export function worstTryUsd(kind: Kind, system: string, user: string): number {
  const price = CLAUDE_PRICES[STEPS[kind].model as ClaudeModel];
  return (2 * (promptSize(system, user) * price.cacheWrite + CLAUDE_LIMITS[kind].maxTokens * price.output)) / 1_000_000;
}

/** Takes one of the visitor's tries and sets its worst cost aside, or says which limit is reached. `settle` puts the real cost in its place, `giveBack` undoes both. */
export function takeTry(tries: Tries, visitor: string, kind: Kind, worstUsd: number, env: Record<string, string | undefined>, now: Date): "try_used" | "try_full" | { settle: (usd: number) => void; giveBack: () => void } {
  const day = now.toISOString().slice(0, 10);
  if (tries.day !== day) Object.assign(tries, { ...noTries(), day });
  const mine = tries.visitors.get(visitor);
  if (mine && mine[kind] >= KINDS[kind]) return "try_used";
  if (!mine && tries.visitors.size >= TRY_VISITORS) return "try_full";
  // Not a number: nothing is allowed.
  if (!(tries.usd + worstUsd <= Number(optionalSetting("OPEN_TRY_DAILY_USD", env) ?? TRY_DAILY_USD))) return "try_full";
  tries.visitors.set(visitor, { moments: 0, problems: 0, ...mine, [kind]: (mine?.[kind] ?? 0) + 1 });
  tries.usd += worstUsd;
  // After midnight the counts are new ones.
  const settle = (usd: number) => {
    if (tries.day === day) tries.usd += usd - worstUsd;
  };
  return {
    settle,
    giveBack: () => {
      settle(0);
      const used = tries.day === day && tries.visitors.get(visitor);
      if (!used) return;
      used[kind]--;
      // The place is free again too.
      if (Object.values(used).every((n) => n === 0)) tries.visitors.delete(visitor);
    },
  };
}
