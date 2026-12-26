import type { Conversation } from "./conversation";
import type { Problem, Report } from "./report";
import type { Moment } from "./types";

// The answer guide (PQ-61): a card for each question our side answered badly, differently or not at all. Code picks; nothing is written new.

export type Card = {
  question: string;
  /** What customers asked or needed, the clearest first. */
  asked: Moment[];
  /** What our side said that was wrong, unsure or not so. */
  said: Moment[];
  /** Answers that were clear and true: from sales calls that were won first, from lost ones last. It is not said that an answer won a call. */
  good: Moment[];
  /** The description's own words, when no conversation holds a good answer. */
  fact: string;
  /** Two conversations hold different answers of ours, one of them right. */
  differ: boolean;
  /** What customers asked holds a question: else they only said something. */
  asks: boolean;
  /** The fix is in the offer: a better answer does not repair it. */
  offer: boolean;
};

const SAID = new Set(["weak_answer", "promise"]);

/** Our wrong or unsure answers. A line that also holds a clear, true answer is no such one: its words were cut out of it. */
const saidIn = ({ moments, good }: Problem): Moment[] =>
  moments.filter((m) => SAID.has(m.kind) && !good.some((g) => g.conversation === m.conversation && g.lines.some((line) => m.lines.includes(line))));

const isQuestion = (m: Moment): boolean => /[?？؟]/.test(m.quote);

/** Won, still open or not known, customer service, lost. */
const place = ({ type, result }: Pick<Conversation, "type" | "result">): number => (type === "service" ? 2 : result === "won" ? 0 : result === "lost" ? 3 : 1);

type Talks = ReadonlyMap<string, Pick<Conversation, "type" | "result">>;

const cardOf = (problem: Problem, talks: Talks): Card => {
  const theirs = problem.moments.filter((m) => m.who === "customer");
  const order = (m: Moment) => (isQuestion(m) ? 0 : 3) + (m.kind === "open_question" ? 0 : m.kind === "need" ? 1 : 2);
  const said = saidIn(problem);
  return {
    question: problem.question || problem.title,
    asked: [...theirs].sort((a, b) => order(a) - order(b)),
    said,
    good: [...problem.good].sort((a, b) => place(talks.get(a.conversation)!) - place(talks.get(b.conversation)!)),
    fact: problem.good.length > 0 ? "" : problem.fact,
    differ: problem.good.some((g) => said.some((m) => m.conversation !== g.conversation)),
    asks: theirs.some(isQuestion),
    offer: problem.fix === "offer",
  };
};

/**
 * What the business gets wrong first, then what came up once. What was seen with one of our people only has no card: that is for a talk in
 * private, not for a page the whole team reads. Where the offer itself is what is missing, a true "no" repairs nothing: such a problem has a
 * card only when our side said something wrong or unsure about it.
 */
export function guideOf(report: Pick<Report, "main" | "once">, talks: Talks): Card[] {
  return [...report.main, ...report.once].filter((p) => saidIn(p).length > 0 || (p.fix !== "offer" && p.moments.some((m) => m.kind === "open_question"))).map((p) => cardOf(p, talks));
}
