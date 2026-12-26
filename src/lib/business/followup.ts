import { customerKey, dayOfLine, type Conversation } from "./conversation";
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
export type FollowUp = { date: string; before: Side; after: Side; /** Conversations without a date, which are on neither side. */ undated: number; state: "raised" | "not_raised" | "too_early" | "no_date" };

/** The day itself counts as after it. A conversation without a date is in neither count. A chat that goes on after the fix is in both, and each message counts with its own day. */
export function followUp(problem: Pick<Problem, "conversations"> & Partial<Pick<Problem, "moments">>, conversations: readonly Conversation[], date: string): FollowUp {
  const raised = new Set(problem.conversations);
  const side = (isIn: (day: string) => boolean): Side => {
    const of = dated.filter((c) => (c.days ?? [c.date]).some((day) => isIn(day || c.date)));
    // Without days of its own a conversation raised it on its one day.
    const raisedIn = (c: Conversation) => raised.has(c.id) && (!c.days || !problem.moments || problem.moments.some((m) => m.conversation === c.id && m.lines.some((line) => isIn(dayOfLine(c, line)))));
    return { customers: new Set(of.filter(raisedIn).map((c) => customerKey(c.customer))).size, conversations: of.length };
  };
  const dated = conversations.filter((c) => c.date);
  // One of its own conversations has no date: it may be after the fix, so nothing is concluded from silence.
  const unsure = conversations.some((c) => !c.date && raised.has(c.id));
  const before = side((day) => day < date);
  const after = side((day) => day >= date);
  return { date, before, after, undated: conversations.length - dated.length, state: after.customers > 0 ? "raised" : unsure ? "no_date" : after.conversations >= MIN_AFTER ? "not_raised" : "too_early" };
}

/** The date of the problem's first conversation, when it was not there from the start; else null. */
export function newSince(problem: Pick<Problem, "firstDate" | "conversations">, conversations: readonly Conversation[]): string | null {
  const own = new Set(problem.conversations);
  // A conversation without a date may be the first one.
  if (!problem.firstDate || conversations.some((c) => own.has(c.id) && !c.date)) return null;
  return conversations.filter((c) => c.date && c.date < problem.firstDate && !own.has(c.id)).length >= MIN_BEFORE_NEW ? problem.firstDate : null;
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
