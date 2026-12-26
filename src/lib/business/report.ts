import { customerKey, dayOfLine, type Conversation } from "./conversation";
import { fold, type Member } from "./team";
import type { Fix, Group, Moment, MomentKind } from "./types";

// The business report, counted and ordered by code from the checked moments and their groups (PQ-59). The AI has no say in any of it.

/** A main problem has at least this many different customers. */
export const MIN_CUSTOMERS = 2;
/** With fewer sales calls behind a problem, nothing is concluded about lost and won. */
export const MIN_SALES_CALLS = 5;
/** One of our people stands behind a problem almost alone from this many of its conversations on, and this share of them (PQ-66). */
export const MIN_ONE_PERSON = 3;
export const ONE_PERSON_SHARE = 0.75;

export type Problem = {
  title: string;
  fix: Fix;
  question: string;
  fact: string;
  /** What shows the problem, by date. Good answers stand apart. */
  moments: Moment[];
  good: Moment[];
  /** The conversations behind it, by date. */
  conversations: string[];
  /** One name for each customer company. */
  customers: string[];
  lostCustomers: number;
  salesCalls: number;
  lostCalls: number;
  wonCalls: number;
  /** Fewer than MIN_SALES_CALLS sales calls behind it. */
  tooFewCalls: boolean;
  /** Only when it is about a question that the right answer settles (a true "no" repairs no missing offer), and calls with an ending stand on both sides: how those with a clear, true answer of ours ended, and those without. */
  answered: Answered | null;
  /** How many of our people it was seen with, and never who. `of`: how many the team has, when the description says. */
  people: number;
  firstDate: string;
};

export type Ends = { won: number; lost: number };
export type Answered = { clear: Ends; unclear: Ends };

export type Report = {
  conversations: number;
  customers: number;
  salesCalls: number;
  lostCalls: number;
  wonCalls: number;
  main: Problem[];
  /** One customer only, and not in the list below. */
  once: Problem[];
  /** Two customers or more, or three conversations or more with one, but only, or almost only, with one of our people. */
  onePerson: Problem[];
};

const SEVERITY = { high: 3, medium: 2, low: 1 } as const;

const byDate = (a: Conversation, b: Conversation) => (a.date || "9999").localeCompare(b.date || "9999") || a.id.localeCompare(b.id, "en", { numeric: true });

/** Whose doing a moment is: the one of ours who said it, else the one who had the conversation. */
const personOf = (moment: Moment, conversation: Pick<Conversation, "person">) => fold(moment.person ?? conversation.person);

/** An answer of ours that was wrong or unsure, or a question that got none. */
const UNCLEAR: ReadonlySet<MomentKind> = new Set(["weak_answer", "promise", "open_question"]);

/** A line that also holds a clear, true answer holds no wrong or unsure one: those words were cut out of it. */
export const besideClear = (m: Pick<Moment, "kind" | "who" | "conversation" | "lines">, all: readonly Pick<Moment, "kind" | "conversation" | "lines">[]): boolean =>
  m.who === "us" && all.some((g) => g.kind === "good_answer" && g.conversation === m.conversation && g.lines.some((line) => m.lines.includes(line)));

/**
 * How the sales calls ended in which our answer was clear and true, and those in which it was wrong, unsure or missing. A call with both is
 * one without. A call that is still open says nothing yet. It is what came together, never a cause.
 */
export function answeredOf(moments: readonly Pick<Moment, "kind" | "who" | "conversation" | "lines">[], conversations: ReadonlyMap<string, Pick<Conversation, "type" | "result">>): Answered | null {
  const unclear = new Set(moments.filter((m) => UNCLEAR.has(m.kind) && !besideClear(m, moments)).map((m) => m.conversation));
  const clear = new Set(moments.filter((m) => m.kind === "good_answer" && !unclear.has(m.conversation)).map((m) => m.conversation));
  const ends = (ids: ReadonlySet<string>): Ends => {
    const calls = [...ids].map((id) => conversations.get(id)!).filter((c) => c.type === "sales");
    return { won: calls.filter((c) => c.result === "won").length, lost: calls.filter((c) => c.result === "lost").length };
  };
  const both = { clear: ends(clear), unclear: ends(unclear) };
  return both.clear.won + both.clear.lost > 0 && both.unclear.won + both.unclear.lost > 0 ? both : null;
}

/**
 * Seen with one of our people only, or almost only: with someone who stands behind at least 3 of its conversations and 75% of them, for one
 * weak line of a colleague makes no problem of the business. `people`: who each moment is about, in the same order, empty when unknown.
 * Someone unknown may be the same person, as long as the one who is known stands behind at least half of it. With nobody known this cannot be said.
 * What customers say the offer lacks is nobody's doing, whoever was on the call; as soon as our own words or our handling show it, it is.
 */
export function isOnePerson(fix: Fix, moments: readonly Pick<Moment, "kind" | "who" | "conversation">[], people: readonly string[]): boolean {
  if (fix === "offer" && moments.every((m) => m.who === "customer" && m.kind !== "poor_handling")) return false;
  const known = new Set(people.filter(Boolean));
  const all = new Set(moments.map((m) => m.conversation)).size;
  if (known.size === 1) return new Set(moments.filter((_, i) => people[i]).map((m) => m.conversation)).size * 2 >= all;
  // Two people who had the same conversations together are two.
  return [...known].filter((person) => {
    const theirs = new Set(moments.filter((_, i) => people[i] === person).map((m) => m.conversation)).size;
    return theirs >= MIN_ONE_PERSON && theirs >= all * ONE_PERSON_SHARE;
  }).length === 1;
}

/** Where the fix of a moment that is in no group belongs, by its kind. */
const FIX_OF: Record<MomentKind, Fix> = { problem: "offer", need: "offer", open_question: "missing_answer", promise: "promise", weak_answer: "missing_answer", poor_handling: "conversation", good_answer: "missing_answer" };

export function buildReport(conversations: readonly Conversation[], moments: readonly Moment[], groups: readonly Group[]): Report {
  const ordered = [...conversations].sort(byDate);
  const place = new Map(ordered.map((c, i) => [c.id, i]));
  const byId = new Map(moments.map((m) => [m.id, m]));
  const conversationOf = new Map(ordered.map((c) => [c.id, c]));
  // How the last sales call that was decided ended: a customer who was lost and then won is not lost.
  const ended = new Map([...ordered.filter((c) => !c.date), ...ordered.filter((c) => c.date)].filter((c) => c.result === "won" || c.result === "lost").map((c) => [customerKey(c.customer), c.result]));

  const peopleBehind = (shown: readonly Moment[]) => shown.map((m) => personOf(m, ordered[place.get(m.conversation)!]));

  const problemOf = (group: Group): Problem => {
    const mine = group.momentIds.map((id) => byId.get(id)!).sort((a, b) => place.get(a.conversation)! - place.get(b.conversation)!);
    const shown = mine.filter((m) => m.kind !== "good_answer");
    const ids = new Set(shown.map((m) => m.conversation));
    const behind = ordered.filter((c) => ids.has(c.id));
    const names = new Map<string, string>();
    for (const c of behind) if (!names.has(customerKey(c.customer))) names.set(customerKey(c.customer), c.customer);
    const sales = behind.filter((c) => c.type === "sales");
    return {
      title: group.title,
      fix: group.fix,
      question: group.question,
      fact: group.fact,
      moments: shown,
      good: mine.filter((m) => m.kind === "good_answer"),
      conversations: behind.map((c) => c.id),
      customers: [...names.values()],
      lostCustomers: [...names.keys()].filter((key) => ended.get(key) === "lost").length,
      salesCalls: sales.length,
      lostCalls: sales.filter((c) => c.result === "lost").length,
      wonCalls: sales.filter((c) => c.result === "won").length,
      tooFewCalls: sales.length < MIN_SALES_CALLS,
      answered: group.question && group.fix !== "offer" ? answeredOf(mine, conversationOf) : null,
      people: new Set(peopleBehind(shown).filter(Boolean)).size,
      firstDate: shown.map((m) => dayOfLine(conversationOf.get(m.conversation)!, m.lines[0] ?? "")).filter(Boolean).sort()[0] ?? "",
    };
  };

  const grouped = new Set(groups.flatMap((g) => g.momentIds));
  // What the AI put in no group is not lost: it stands alone, and so among what was mentioned once.
  const loose = moments.filter((m) => m.kind !== "good_answer" && (m.who === "customer" || m.kind === "poor_handling") && !grouped.has(m.id)).map((m): Group => ({ title: m.summary, fix: FIX_OF[m.kind], momentIds: [m.id], question: "", fact: "" }));
  const problems = [...groups, ...loose]
    .map(problemOf)
    // Our side's words alone are no problem: a customer must be hurt by it. Their own words show it, or, when they were handled poorly, that the call was lost.
    .filter((p) => p.moments.some((m) => m.who === "customer" || (m.kind === "poor_handling" && ordered[place.get(m.conversation)!].result === "lost")));

  // Lost customers count twice, because they are gone. Then the severity, then the earliest.
  const weight = (p: Problem) => p.customers.length + p.lostCustomers;
  const severity = (p: Problem) => p.moments.reduce((sum, m) => sum + SEVERITY[m.severity], 0) / p.moments.length;
  problems.sort((a, b) => weight(b) - weight(a) || severity(b) - severity(a) || a.firstDate.localeCompare(b.firstDate) || a.title.localeCompare(b.title, "en"));

  const alone = (p: Problem) => isOnePerson(p.fix, p.moments, peopleBehind(p.moments));
  const many = problems.filter((p) => p.customers.length >= MIN_CUSTOMERS);
  // One customer again and again with the same person of ours is that person's too. In one or two conversations it may be chance.
  const often = (p: Problem) => p.customers.length >= MIN_CUSTOMERS || p.conversations.length >= MIN_ONE_PERSON;
  const calls = ordered.filter((c) => c.type === "sales");
  return {
    conversations: ordered.length,
    customers: new Set(ordered.map((c) => customerKey(c.customer))).size,
    salesCalls: calls.length,
    lostCalls: calls.filter((c) => c.result === "lost").length,
    wonCalls: calls.filter((c) => c.result === "won").length,
    main: many.filter((p) => !alone(p)),
    onePerson: problems.filter((p) => often(p) && alone(p)),
    once: problems.filter((p) => p.customers.length < MIN_CUSTOMERS && !(often(p) && alone(p))),
  };
}

/** By conversation as they stand, and in each by its lines, so that a question stands before its answer. */
export const inOrder = (moments: readonly Moment[]): Moment[] => {
  const talks = [...new Set(moments.map((m) => m.conversation))];
  const line = (m: Moment) => Number(m.lines[0]?.slice(1));
  return [...moments].sort((a, b) => talks.indexOf(a.conversation) - talks.indexOf(b.conversation) || line(a) - line(b));
};

/** "4 of 6 salespeople": how many of our people a problem was seen with, out of the team's list, by role. Null when the list
 * does not say. For a wrong promise only those count who said it, not a colleague who took the complaint. */
export function peopleOf(problem: Problem, conversations: readonly Conversation[], team: readonly Member[], role: "sales" | "service"): { seen: number; of: number } | null {
  const members = new Set(team.filter((m) => m.role === role).map((m) => fold(m.name)));
  if (members.size === 0) return null;
  const byId = new Map(conversations.map((c) => [c.id, c]));
  const behind = problem.fix === "promise" ? problem.moments.filter((m) => m.who === "us") : problem.moments;
  const seen = new Set(behind.map((m) => personOf(m, byId.get(m.conversation)!)).filter((person) => members.has(person)));
  return seen.size === 0 ? null : { seen: seen.size, of: members.size };
}
