import { customerKey, type Conversation } from "./conversation";
import type { Problem } from "./report";
import type { Group } from "./types";

// Whether a problem the owner marked as fixed is still raised (PQ-62). Code only. A problem nobody marked is never called fixed.

/** Conversations needed after the date before "Not raised since" may be said. */
export const MIN_AFTER = 5;
/** A problem is new when this many conversations before its first one did not have it. shortcut: a plain count; weigh it by how often the problem comes up once there are real reports. */
export const MIN_BEFORE_NEW = 20;

/** The owner's mark. It holds the moments the problem had, so that it finds the problem again when the groups are made anew. */
export type FixMark = { momentIds: string[]; title: string; date: string };

export type Side = { customers: number; conversations: number };
export type FollowUp = { date: string; before: Side; after: Side; state: "raised" | "not_raised" | "too_early" };

/** Conversations on the day itself count as after it. One without a date is in neither count. */
export function followUp(problem: Pick<Problem, "conversations">, conversations: readonly Conversation[], date: string): FollowUp {
  const raised = new Set(problem.conversations);
  const side = (of: readonly Conversation[]): Side => ({ customers: new Set(of.filter((c) => raised.has(c.id)).map((c) => customerKey(c.customer))).size, conversations: of.length });
  const dated = conversations.filter((c) => c.date);
  const before = side(dated.filter((c) => c.date < date));
  const after = side(dated.filter((c) => c.date >= date));
  return { date, before, after, state: after.customers > 0 ? "raised" : after.conversations >= MIN_AFTER ? "not_raised" : "too_early" };
}

/** The date of the problem's first conversation, when it was not there from the start; else null. */
export function newSince(problem: Pick<Problem, "firstDate">, conversations: readonly Conversation[]): string | null {
  return problem.firstDate && conversations.filter((c) => c.date && c.date < problem.firstDate).length >= MIN_BEFORE_NEW ? problem.firstDate : null;
}

/** The mark that belongs to a problem: the one that shares the most moments with it, and at least half of the mark's own. */
export function markOf(problem: Pick<Problem, "moments" | "good">, marks: readonly FixMark[]): FixMark | null {
  const own = new Set([...problem.moments, ...problem.good].map((m) => m.id));
  const [best] = marks
    .map((mark) => ({ mark, shared: mark.momentIds.filter((id) => own.has(id)).length }))
    .filter(({ mark, shared }) => shared > 0 && shared * 2 >= mark.momentIds.length)
    .sort((a, b) => b.shared - a.shared);
  return best?.mark ?? null;
}

export const markFor = (problem: Pick<Group, "title"> & Pick<Problem, "moments" | "good">, date: string): FixMark => ({ momentIds: [...problem.moments, ...problem.good].map((m) => m.id), title: problem.title, date });
