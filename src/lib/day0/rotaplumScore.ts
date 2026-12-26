import { z } from "zod";
import { FIXES, type Fix } from "../business/types";

// Scores a report about the invented company against the planted answers (PQ-59). Code only, written and tested before the first paid run.
// Tests use made-up answers. The real ones are read by scripts/eval.ts alone.

export const FIX_WORDS: Record<string, Fix> = { offer: "offer", promise: "promise", "missing answer": "missing_answer", missing_answer: "missing_answer", conversation: "conversation" };

const said = z.object({ conversation: z.coerce.string(), quote: z.string(), /** Whose words: only the companies of PQ-68 say it. */ side: z.enum(["customer", "us"]).optional() });

export const answersSchema = z.object({
  problems: z.array(
    z.object({
      id: z.coerce.string(),
      title: z.string(),
      fix: z
        .string()
        .transform((fix) => FIX_WORDS[fix.toLowerCase().trim()])
        .pipe(z.enum(FIXES)),
      scope: z.enum(["team", "one person"]),
      evidence: z.array(said),
    }),
  ),
  good_answers: z.array(said.extend({ problem: z.coerce.string() })),
  one_off: z.array(said),
  nothing_wrong: z.array(z.coerce.string()),
  fix_marked: z.object({ problem: z.coerce.string(), date: z.string() }),
});

export type Answers = z.infer<typeof answersSchema>;
export type Planted = Answers["problems"][number];

/** What the score needs of a report: each problem's conversations and its place for the fix, and the quotes with the words they must stand in. */
export type Reported = { title: string; fix: Fix; conversations: string[] };
export type Scored = { main: Reported[]; onePerson: Reported[]; quotes: { quote: string; conversation: string }[] };

export type Score = {
  /** Shown quotes that do not stand in their conversation. */
  quotesNotFound: number;
  quotes: number;
  planted: number;
  found: string[];
  missed: string[];
  falseAlarms: string[];
  nothingWrong: number;
  fixRight: string[];
};

const conversationsOf = (planted: Planted, among: ReadonlySet<string>) => new Set(planted.evidence.map((e) => e.conversation).filter((id) => among.has(id)));

/** How many of the reported problem's conversations are evidence of the planted one, or 0 when that is too few to count as the same problem. */
export function overlap(reported: Pick<Reported, "conversations">, planted: ReadonlySet<string>): number {
  const own = [...new Set(reported.conversations)];
  const shared = own.filter((id) => planted.has(id)).length;
  return shared >= Math.min(2, own.length) && shared * 2 >= own.length ? shared : 0;
}

/**
 * Which planted problem each reported one stands for: the largest overlap first, and one for one, so that a wide group cannot count for two.
 */
function match(reported: readonly Reported[], planted: readonly Planted[], among: ReadonlySet<string>): Map<string, Reported> {
  const pairs = reported.flatMap((r) => planted.map((p) => ({ r, p, shared: overlap(r, conversationsOf(p, among)) }))).filter((pair) => pair.shared > 0);
  pairs.sort((a, b) => b.shared - a.shared || b.shared / b.r.conversations.length - a.shared / a.r.conversations.length);
  const matched = new Map<string, Reported>();
  const used = new Set<Reported>();
  for (const { r, p } of pairs) {
    if (matched.has(p.id) || used.has(r)) continue;
    matched.set(p.id, r);
    used.add(r);
  }
  return matched;
}

/**
 * Whether a reported problem is the planted habit of one person: it shares enough with it, and with no other planted problem more. The habit
 * may share its conversations with other problems, and then a right report of those is not a report of the habit (PQ-68).
 */
export function isHabit(reported: Pick<Reported, "conversations">, habit: Planted, planted: readonly Planted[], among: ReadonlySet<string>): boolean {
  const shared = overlap(reported, conversationsOf(habit, among));
  return shared > 0 && planted.every((p) => p === habit || overlap(reported, conversationsOf(p, among)) <= shared);
}

/**
 * `among`: the conversations that were read, with the customer of each. A planted problem that fewer than 2 of their customers show cannot be
 * found in them and is not asked for (it matters for round 1 only; for all 60 every planted problem counts).
 */
export function score(answers: Answers, report: Scored, among: ReadonlyMap<string, { customer: string; text: string }>): Score {
  const ids = new Set(among.keys());
  const whole = answers.problems.every((p) => p.evidence.every((e) => ids.has(e.conversation)));
  const planted = whole ? answers.problems : answers.problems.filter((p) => new Set([...conversationsOf(p, ids)].map((id) => among.get(id)!.customer)).size >= 2);
  const main = match(report.main, planted, ids);
  const alone = match(report.onePerson, planted, ids);
  // One person's problem is found under the one-person line only, and not when a problem of the business is that habit too.
  const right = new Map(planted.flatMap((p) => {
    const hit = p.scope === "team" ? main.get(p.id) : report.main.some((r) => isHabit(r, p, planted, ids)) ? undefined : alone.get(p.id);
    return hit ? [[p.id, hit] as const] : [];
  }));
  const used = new Set(report.main.flatMap((r) => r.conversations));
  const nothing = answers.nothing_wrong.filter((id) => ids.has(id));
  return {
    quotes: report.quotes.length,
    quotesNotFound: report.quotes.filter(({ quote, conversation }) => !quote.split(" … ").every((part) => among.get(conversation)?.text.includes(part))).length,
    planted: planted.length,
    found: planted.filter((p) => right.has(p.id)).map((p) => p.id),
    missed: planted.filter((p) => !right.has(p.id)).map((p) => p.id),
    falseAlarms: nothing.filter((id) => used.has(id)),
    nothingWrong: nothing.length,
    fixRight: planted.filter((p) => right.get(p.id)?.fix === p.fix).map((p) => p.id),
  };
}

export type Marks = { quotes: boolean; found: boolean; falseAlarms: boolean; fix: boolean };

/** The pass marks of the plan, for all 60 conversations and 10 planted problems. */
export const marks = (s: Score): Marks => ({ quotes: s.quotesNotFound === 0, found: s.found.length >= 8, falseAlarms: s.falseAlarms.length <= 1, fix: s.fixRight.length >= 7 });
