import { customerKey, type Conversation } from "./conversation";
import { fold, type Member } from "./team";
import type { Fix, Group, Moment } from "./types";

// The business report, counted and ordered by code from the checked moments and their groups (PQ-59). The AI has no say in any of it.

/** A main problem has at least this many different customers. */
export const MIN_CUSTOMERS = 2;
/** With fewer sales calls behind a problem, nothing is concluded about lost and won. */
export const MIN_SALES_CALLS = 5;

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
  /** How many of our people it was seen with, and never who. `of`: how many the team has, when the description says. */
  people: number;
  firstDate: string;
};

export type Report = {
  conversations: number;
  customers: number;
  salesCalls: number;
  lostCalls: number;
  wonCalls: number;
  main: Problem[];
  /** One customer only. */
  once: Problem[];
  /** Two customers or more, but one of our people only. */
  onePerson: Problem[];
};

const SEVERITY = { high: 3, medium: 2, low: 1 } as const;

const byDate = (a: Conversation, b: Conversation) => (a.date || "9999").localeCompare(b.date || "9999") || a.id.localeCompare(b.id, "en", { numeric: true });

/** Behaviour of one person, unknown people counted as no other person. What the offer lacks is nobody's behaviour, whoever was on the call. */
export function isOnePerson(fix: Fix, behind: readonly Pick<Conversation, "person">[]): boolean {
  return fix !== "offer" && new Set(behind.map((c) => fold(c.person)).filter(Boolean)).size <= 1;
}

export function buildReport(conversations: readonly Conversation[], moments: readonly Moment[], groups: readonly Group[]): Report {
  const ordered = [...conversations].sort(byDate);
  const place = new Map(ordered.map((c, i) => [c.id, i]));
  const byId = new Map(moments.map((m) => [m.id, m]));
  const lost = new Set(ordered.filter((c) => c.result === "lost").map((c) => customerKey(c.customer)));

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
      lostCustomers: [...names.keys()].filter((key) => lost.has(key)).length,
      salesCalls: sales.length,
      lostCalls: sales.filter((c) => c.result === "lost").length,
      wonCalls: sales.filter((c) => c.result === "won").length,
      tooFewCalls: sales.length < MIN_SALES_CALLS,
      people: new Set(behind.map((c) => fold(c.person)).filter(Boolean)).size,
      firstDate: behind.find((c) => c.date)?.date ?? "",
    };
  };

  const grouped = new Set(groups.flatMap((g) => g.momentIds));
  // What the AI put in no group is not lost: it stands alone, and so among what was mentioned once.
  const loose = moments.filter((m) => m.kind !== "good_answer" && m.who === "customer" && !grouped.has(m.id)).map((m): Group => ({ title: m.summary, fix: "offer", momentIds: [m.id], question: "", fact: "" }));
  const problems = [...groups, ...loose]
    .map(problemOf)
    // Our side's words alone are no problem: a customer must be hurt by it. Their own words show it, or, when they were handled poorly, that the call was lost.
    .filter((p) => p.moments.some((m) => m.who === "customer" || (m.kind === "poor_handling" && ordered[place.get(m.conversation)!].result === "lost")));

  // Lost customers count twice, because they are gone. Then the severity, then the earliest.
  const weight = (p: Problem) => p.customers.length + p.lostCustomers;
  const severity = (p: Problem) => p.moments.reduce((sum, m) => sum + SEVERITY[m.severity], 0) / p.moments.length;
  problems.sort((a, b) => weight(b) - weight(a) || severity(b) - severity(a) || a.firstDate.localeCompare(b.firstDate) || a.title.localeCompare(b.title, "en"));

  const alone = (p: Problem) => isOnePerson(p.fix, p.conversations.map((id) => ordered[place.get(id)!]));
  const many = problems.filter((p) => p.customers.length >= MIN_CUSTOMERS);
  const calls = ordered.filter((c) => c.type === "sales");
  return {
    conversations: ordered.length,
    customers: new Set(ordered.map((c) => customerKey(c.customer))).size,
    salesCalls: calls.length,
    lostCalls: calls.filter((c) => c.result === "lost").length,
    wonCalls: calls.filter((c) => c.result === "won").length,
    main: many.filter((p) => !alone(p)),
    onePerson: many.filter(alone),
    once: problems.filter((p) => p.customers.length < MIN_CUSTOMERS),
  };
}

/** "4 of 6 salespeople": how many of our people a problem was seen with, out of the team's list, by role. Null when the list does not say. */
export function peopleOf(problem: Problem, conversations: readonly Conversation[], team: readonly Member[], role: "sales" | "service"): { seen: number; of: number } | null {
  const members = new Set(team.filter((m) => m.role === role).map((m) => fold(m.name)));
  if (members.size === 0) return null;
  const seen = new Set(conversations.filter((c) => problem.conversations.includes(c.id) && members.has(fold(c.person))).map((c) => fold(c.person)));
  return seen.size === 0 ? null : { seen: seen.size, of: members.size };
}
