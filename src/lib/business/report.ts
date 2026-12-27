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
  /** Seen only, or almost only, with the owner, who said so: shown openly, from the owner's own conversations (PQ-85). */
  yours?: true;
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
  /** The owner said who they are, and their points still stand in the line at the end: shown openly, the rest would point at a colleague. */
  ownerKept: boolean;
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
 * Gives that person, or null.
 */
export function onePersonOf(fix: Fix, moments: readonly Pick<Moment, "kind" | "who" | "conversation">[], people: readonly string[]): string | null {
  if (fix === "offer" && moments.every((m) => m.who === "customer" && m.kind !== "poor_handling")) return null;
  const known = [...new Set(people.filter(Boolean))];
  const all = new Set(moments.map((m) => m.conversation)).size;
  if (known.length === 1) return new Set(moments.filter((_, i) => people[i]).map((m) => m.conversation)).size * 2 >= all ? known[0] : null;
  // Two people who had the same conversations together are two.
  const behind = known.filter((person) => {
    const theirs = new Set(moments.filter((_, i) => people[i] === person).map((m) => m.conversation)).size;
    return theirs >= MIN_ONE_PERSON && theirs >= all * ONE_PERSON_SHARE;
  });
  return behind.length === 1 ? behind[0] : null;
}

export const isOnePerson = (...seen: Parameters<typeof onePersonOf>): boolean => onePersonOf(...seen) !== null;

/**
 * Whether the owner's own points may be shown openly (PQ-85). Then whatever stays closed is not the owner's, so it must not point at one
 * colleague. It may when no colleague stands behind two conversations (less can't be a habit), or else, in each kind of conversation that a
 * colleague had, when two colleagues had enough of them to be either: 3 each at least, and the second at least half as many as the first.
 * Decided from who had how many conversations only, never from what the problems are, so that the answer itself tells nothing.
 * shortcut: a closed problem with many more customers than the second colleague had still points at the first, as it does without an owner.
 */
function canOpen(behind: ReadonlyMap<string, readonly Conversation["type"][]>, owner: string): boolean {
  const colleagues = [...behind].filter(([person, types]) => person !== owner && types.length >= MIN_CUSTOMERS).map(([, types]) => types);
  return (["sales", "service"] as const).every((type) => {
    const [first = 0, second = 0] = colleagues.map((types) => types.filter((t) => t === type).length).sort((a, b) => b - a);
    return first === 0 || (second >= MIN_ONE_PERSON && second * 2 >= first);
  });
}

/** Where the fix of a moment that is in no group belongs, by its kind. */
const FIX_OF: Record<MomentKind, Fix> = { problem: "offer", need: "offer", open_question: "missing_answer", promise: "promise", weak_answer: "missing_answer", poor_handling: "conversation", good_answer: "missing_answer" };

/** `owner`: the name of the owner, when the person at this computer said who that is. */
export function buildReport(conversations: readonly Conversation[], moments: readonly Moment[], groups: readonly Group[], owner = ""): Report {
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
  // Our side's words alone are no problem: a customer must be hurt by it. Their own words show it, or, when they were handled poorly, that the call was lost.
  const hurts = (p: Problem) => p.moments.some((m) => m.who === "customer" || (m.kind === "poor_handling" && ordered[place.get(m.conversation)!].result === "lost"));
  const all = [...groups, ...loose].map((group) => ({ group, problem: problemOf(group) })).filter(({ problem }) => hurts(problem));

  // PQ-85. Who stands behind how many conversations, of which kind.
  const mine = fold(owner);
  const behind = new Map<string, Conversation["type"][]>();
  for (const c of ordered)
    for (const person of new Set([fold(c.person), ...moments.filter((m) => m.conversation === c.id && m.person).map((m) => fold(m.person!))]))
      if (person) behind.set(person, [...(behind.get(person) ?? []), c.type]);
  const open = mine !== "" && canOpen(behind, mine);
  const others = [...behind].some(([person, types]) => person !== mine && types.length >= MIN_CUSTOMERS);
  // The owner's own conversations, and those that nobody of ours ever answered: nobody else can be read out of them.
  const owns = (m: Moment) => {
    const c = conversationOf.get(m.conversation)!;
    return personOf(m, c) === mine || c.lines.every((line) => line.role === "customer");
  };

  // One customer again and again with the same person of ours is that person's too. In one or two conversations it may be chance.
  const often = (p: Problem) => p.customers.length >= MIN_CUSTOMERS || p.conversations.length >= MIN_ONE_PERSON;
  const problems = all.flatMap(({ group, problem }) => {
    const person = often(problem) ? onePersonOf(problem.fix, problem.moments, peopleBehind(problem.moments)) : null;
    if (person === null) return [{ ...problem, alone: false }];
    if (!open) return [{ ...problem, alone: true }];
    if (person === mine) {
      const own = problemOf({ ...group, momentIds: group.momentIds.filter((id) => owns(byId.get(id)!)) });
      return [hurts(own) ? { ...own, yours: true as const, alone: false } : { ...problem, alone: true }];
    }
    // With no colleague who could have a habit, a point of theirs would be named by the line it stands in: it is not listed.
    return others ? [{ ...problem, alone: true }] : [];
  });

  // Lost customers count twice, because they are gone. Then the severity, then the earliest.
  const weight = (p: Problem) => p.customers.length + p.lostCustomers;
  const severity = (p: Problem) => p.moments.reduce((sum, m) => sum + SEVERITY[m.severity], 0) / p.moments.length;
  problems.sort((a, b) => weight(b) - weight(a) || severity(b) - severity(a) || a.firstDate.localeCompare(b.firstDate) || a.title.localeCompare(b.title, "en"));

  const many = problems.filter((p) => p.customers.length >= MIN_CUSTOMERS);
  const calls = ordered.filter((c) => c.type === "sales");
  const listed = ({ alone, ...p }: Problem & { alone: boolean }): Problem => p;
  const onePerson = problems.filter((p) => p.alone).map(listed);
  return {
    conversations: ordered.length,
    customers: new Set(ordered.map((c) => customerKey(c.customer))).size,
    salesCalls: calls.length,
    lostCalls: calls.filter((c) => c.result === "lost").length,
    wonCalls: calls.filter((c) => c.result === "won").length,
    main: many.filter((p) => !p.alone).map(listed),
    onePerson,
    once: problems.filter((p) => p.customers.length < MIN_CUSTOMERS && !p.alone).map(listed),
    ownerKept: mine !== "" && !open && onePerson.length > 0,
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
