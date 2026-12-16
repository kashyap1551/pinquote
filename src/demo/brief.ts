import { DEMO } from "../app/wording";
import { quoteParts } from "../lib/evidence/verify";
import { NO_SEVERITY_WEIGHT, WEIGHTS, type Filter } from "../lib/insights/rank";
import { viewDemo, type DemoFinding, type DemoModel, type DemoView, type Mix, type ProblemView } from "./view";

// The one-page brief, as Markdown. Made by code from what the page shows: no AI call.

/** "3 blockers, 2 major, 0 minor": one separator that reads as a list, and "blocker" in the plural only where it is a count of things. */
export const mixText = (mix: Mix): string =>
  (["blocker", "major", "minor", "none"] as const)
    // "Not rated" is named only when there is one.
    .filter((severity) => severity !== "none" || mix.none > 0)
    .map((severity) => `${mix[severity]} ${severity === "blocker" && mix.blocker !== 1 ? DEMO.mix.blockers : DEMO.mix[severity]}`)
    .join(", ");

/** Whole scores without a decimal, the others with one: 13, 6.8 (6.75 before it is rounded; the ranking uses the exact score). */
export const scoreText = (score: number): string => String(Math.round(score * 10) / 10);

export const scoreLine = (): string => DEMO.scoreLine(WEIGHTS.blocker, WEIGHTS.major, WEIGHTS.minor);

const weight = (f: DemoFinding) => (f.severity ? WEIGHTS[f.severity] : NO_SEVERITY_WEIGHT);

/** Two quotes for a theme: the most severe first, and from two different customers when there are two. `count`: for more than two. */
export function briefQuotes(theme: ProblemView, count = 2): DemoFinding[] {
  const sorted = [...theme.items].sort((a, b) => weight(b) - weight(a));
  const first = sorted.filter((f, i) => sorted.findIndex((g) => g.customerId === f.customerId) === i);
  return [...first, ...sorted.filter((f) => !first.includes(f))].slice(0, count);
}

/** What stands where the themes would, when there is none. A finding the grouping left out, or the quote check did, is not an absent problem. */
export function noTheme(model: DemoModel, view: DemoView): string {
  const loose = view.ungrouped.filter((f) => f.kind !== "praise").length;
  if (loose > 0) return DEMO.onlyLoose(loose);
  return model.findings.length === 0 && model.leftOut ? DEMO.noneHeld : DEMO.noProblems;
}

// Text from a call or a model stays on one line and cannot shape the file.
export const md = (text: string) => text.replace(/\s+/g, " ").trim().replace(/[\\`*_[\]<>#|]/g, "\\$&");

/** A finding's quote as Markdown: each part of a quote in parts on its own line, with the words that say so between them (PQ-50). */
export const quoteBlock = (model: DemoModel, f: DemoFinding, who: string): string[] => [
  ...quoteParts(model.calls[f.customerId], f).flatMap((part, i) => [...(i > 0 ? [`> ${DEMO.laterInCall}`, ">"] : []), `> "${md(part.quote)}"`, ">"]),
  `> ${md(who)}, ${DEMO.lines(f.lines)}`,
  "",
];

export function brief(model: DemoModel, filter: Filter = {}): string {
  const view = viewDemo(model, filter);
  const nameOf = new Map(model.customers.map((c) => [c.id, c.name]));
  const filters = [
    ...(filter.plan?.length ? [`${DEMO.plan}: ${filter.plan.join(", ")}`] : []),
    ...(filter.country?.length ? [`${DEMO.country}: ${filter.country.map((code) => model.countries[code] ?? code).join(", ")}`] : []),
  ];
  const themes = view.problems.slice(0, 3).flatMap((theme, i) => [
    `### ${i + 1}. ${md(theme.name)}`,
    "",
    `${DEMO.customers(theme.customers)} · ${DEMO.findings(theme.findings)} · ${mixText(theme.mix)} · ${DEMO.score(scoreText(theme.score))}`,
    "",
    ...briefQuotes(theme).flatMap((f) => quoteBlock(model, f, nameOf.get(f.customerId)!)),
  ]);
  return [
    `# ${DEMO.brief.title}`,
    "",
    model.note ?? DEMO.note(model.customers.length),
    "",
    DEMO.brief.filters(filters),
    DEMO.counting(view.calls, model.customers.length),
    "",
    `## ${DEMO.brief.topThree}`,
    "",
    ...(themes.length > 0 ? [...themes, scoreLine()] : [view.praise.length > 0 || view.ungrouped.length > 0 || filters.length === 0 ? noTheme(model, view) : DEMO.empty]),
    "",
  ].join("\n");
}
