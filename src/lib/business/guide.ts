import type { Problem, Report } from "./report";
import type { Moment } from "./types";

// The answer guide (PQ-61): a card for each question our side answered badly, differently or not at all. Code picks; nothing is written new.

export type Card = {
  question: string;
  /** What customers asked or needed, the clearest first. */
  asked: Moment[];
  /** What our side said that was wrong, unsure or not so. */
  said: Moment[];
  /** Answers that were clear and right. */
  good: Moment[];
  /** The description's own words, when no conversation holds a good answer. */
  fact: string;
  /** Two conversations hold different answers of ours, one of them right. */
  differ: boolean;
};

const SAID = new Set(["weak_answer", "promise"]);

const cardOf = (problem: Problem): Card => {
  const theirs = problem.moments.filter((m) => m.who === "customer");
  const order = (m: Moment) => (m.kind === "open_question" ? 0 : m.kind === "need" ? 1 : 2);
  const said = problem.moments.filter((m) => SAID.has(m.kind));
  return {
    question: problem.question || problem.title,
    asked: [...theirs].sort((a, b) => order(a) - order(b)),
    said,
    good: problem.good,
    fact: problem.good.length > 0 ? "" : problem.fact,
    differ: problem.good.some((g) => said.some((m) => m.conversation !== g.conversation)),
  };
};

/**
 * What the business gets wrong first, then what came up once. What was seen with one of our people only has no card: that is for a talk in
 * private, not for a page the whole team reads.
 */
export function guideOf(report: Pick<Report, "main" | "once">): Card[] {
  return [...report.main, ...report.once].filter((p) => p.moments.some((m) => SAID.has(m.kind) || m.kind === "open_question")).map(cardOf);
}
