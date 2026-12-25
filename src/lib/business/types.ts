// The words the report is made of (PQ-59). A moment is one thing in one conversation, with its exact words. A problem is a group of moments.

export const FIXES = ["offer", "promise", "missing_answer", "conversation"] as const;
/** Where a fix belongs: the offer itself, what our side says of it, an answer our people don't have, or the way people are handled. */
export type Fix = (typeof FIXES)[number];

export const MOMENT_KINDS = ["problem", "need", "open_question", "promise", "weak_answer", "poor_handling", "good_answer"] as const;
export type MomentKind = (typeof MOMENT_KINDS)[number];

export type Who = "customer" | "us";

/** Whose words each kind is made of. Poor handling can be shown by either side's. */
export const SIDE: Record<MomentKind, Who | null> = { problem: "customer", need: "customer", open_question: "customer", promise: "us", weak_answer: "us", poor_handling: null, good_answer: "us" };

export type Severity = "high" | "medium" | "low";

export type Moment = { id: string; conversation: string; kind: MomentKind; who: Who; quote: string; lines: string[]; summary: string; severity: Severity; /** Our words only: which of our people said them, for counting. Never shown. */ person?: string };

/** A group as the AI made it, cleaned by code: every id is known and in one group only. */
export type Group = { title: string; fix: Fix; momentIds: string[]; question: string; fact: string };
