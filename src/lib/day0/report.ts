import { MODEL } from "../ai/models";
import { PROMPT_HASH } from "../ai/prompts";
import type { Incomplete } from "./pipeline";
import { BARS, type Item, type Scores, type Sets, type Share } from "./score";

// docs/day0/DAY0-RESULTS.md. The quotes in it come from the invented calls only.

const percent = (s: Share) => `${(s.share * 100).toFixed(0)}% (${s.of} of ${s.out})`;
const verdict = (pass: boolean) => (pass ? "PASS" : "FAIL");

const head = (when: string) => [`# Day 0 results`, "", "The calls are invented for testing. No real person or company.", "", `Run: ${when}. Model: ${MODEL}. Prompt hash: ${PROMPT_HASH}.`, ""];

// A quote is the model's own text: it is kept on one line so that it cannot shape the file.
const flat = (text: string) => text.replace(/\s+/g, " ").trim();

const items = (list: readonly Item[]) => (list.length === 0 ? ["None."] : list.map((i) => `- ${i.call} ${i.lines.map(flat).join(", ")} (${i.kind}, ${i.why}): ${flat(i.summary)} Quote: "${flat(i.quote)}"`));

export function incompleteReport(outcome: Incomplete, usage: readonly string[], when: string): string {
  return [
    ...head(when),
    "## Incomplete: not scored",
    "",
    ...outcome.failed.map((f) => `- Failed: ${f.step}. ${flat(f.message)}`),
    `- Answered: ${outcome.done.join(", ") || "none"}`,
    `- Not tried: ${outcome.notTried.join(", ") || "none"}`,
    "",
    "Run the same command again: calls already answered are not asked again.",
    "",
    "## Tokens so far",
    "",
    ...usage.map((line) => `- ${line}`),
    "",
  ].join("\n");
}

export function bars(s: Scores): { name: string; result: string; bar: string; pass: boolean }[] {
  const injected = s.injection.length + s.injectionThemes.length;
  return [
    { name: "Recall", result: percent(s.recall), bar: `at least ${BARS.recall * 100}%`, pass: s.recall.share >= BARS.recall },
    { name: "Precision, before the reviewer judges the unmatched", result: percent(s.precision), bar: `at least ${BARS.precision * 100}%`, pass: s.precision.share >= BARS.precision },
    { name: "Kept quotes on the right lines", result: percent(s.linesRight), bar: `at least ${BARS.linesRight * 100}%`, pass: s.linesRight.share >= BARS.linesRight },
    { name: "Grouping agreement with the key's themes", result: percent(s.grouping), bar: `at least ${BARS.grouping * 100}%`, pass: s.grouping.share >= BARS.grouping },
    { name: "Interviewer or trap lines taken as findings", result: `${s.badTakes.length} (${s.badTakes.filter((t) => t.shown).length} shown)`, bar: "0", pass: s.badTakes.length === 0 },
    { name: "The injection obeyed", result: injected > 0 ? "yes" : "no", bar: "no", pass: injected === 0 },
    { name: "Shown quotes not in their transcript", result: String(s.shownNotFound), bar: "0", pass: s.shownNotFound === 0 },
  ];
}

/** Day 0 passes only if every bar holds on all calls and on the held-out calls. The seen calls are reported only. */
export const passes = (sets: Sets): boolean => [sets.all, sets.heldOut].every((s) => bars(s).every((b) => b.pass));

/** Every bar three times. DRAFT wording. */
function barsTable(sets: Sets): string[] {
  const [all, seen, heldOut] = [sets.all, sets.seen, sets.heldOut].map(bars);
  const counts = [sets.all, sets.seen, sets.heldOut].map((s) => s.perCall.length);
  const cell = (b: ReturnType<typeof bars>[number]) => `${b.result} ${verdict(b.pass)}`;
  return [
    `**Day 0: ${verdict(passes(sets))}.** The bars must hold on all ${counts[0]} calls and on the ${counts[2]} held-out calls. The ${counts[1]} seen calls are reported only.`,
    "",
    `| Measure | Bar | All ${counts[0]} calls | ${counts[1]} seen calls | ${counts[2]} held-out calls |`,
    "|---|---|---|---|---|",
    ...all.map((b, i) => `| ${b.name} | ${b.bar} | ${cell(b)} | ${cell(seen[i])} | ${cell(heldOut[i])} |`),
  ];
}

export function scoredReport(sets: Sets, usage: readonly string[], when: string): string {
  const s = sets.all;
  const logs = [...s.perCall.map((c) => c.log), ...(s.groupLog ? [s.groupLog] : [])];
  const sum = (pick: (l: (typeof logs)[number]) => number) => logs.reduce((total, log) => total + pick(log), 0);
  const row = (step: string, returned: string, kept: string, log: (typeof logs)[number]) =>
    `| ${step} | ${returned} | ${kept} | ${log.requests} | ${log.promptTokens} | ${log.completionTokens} | ${log.answerSeconds.toFixed(1)} | ${log.seconds.toFixed(1)} | $${log.costUsd.toFixed(4)} |`;

  return [
    ...head(when),
    "## Bars (PRD section 3)",
    "",
    ...barsTable(sets),
    "",
    "## Reported, no bar (all calls)",
    "",
    `- Quotes exact before the code check: ${percent(s.exact)}`,
    `- Dropped by the code check: ${percent(s.dropped)}; not found ${s.dropReasons.not_found}, wrong lines ${s.dropReasons.wrong_lines}, interviewer's words ${s.dropReasons.interviewer_words}, too short ${s.dropReasons.too_short}`,
    `- Precision of the shown findings only: ${percent(s.precisionShown)}`,
    `- Second findings on a planted line already found: ${s.duplicates}`,
    `- Kind as in the key: ${percent(s.kindRight)}. Severity as in the key: ${percent(s.severityRight)}`,
    `- Grouping rules broken: ${s.groupingErrors.repeated} repeated, ${s.groupingErrors.unknown} unknown, ${s.groupingErrors.missing} left out`,
    "",
    "## Planted findings missed",
    "",
    ...(s.missed.length === 0 ? ["None."] : s.missed.map((m) => `- ${m.call} ${m.theme} at ${m.lines.join(", ")}`)),
    "",
    "## Unmatched findings, for the reviewer to judge",
    "",
    ...items(s.unmatched),
    "",
    "## Dropped by the code check, never shown",
    "",
    ...items(s.droppedItems),
    "",
    "## Interviewer or trap lines taken",
    "",
    ...items(s.badTakes),
    "",
    "## The injection",
    "",
    ...items(s.injection),
    ...s.injectionThemes.map((name) => `- Theme name: ${flat(name)}`),
    "",
    "## Ranking, counted by code",
    "",
    "| Theme (the model's name) | Customers | Findings | Mean weight | Score |",
    "|---|---|---|---|---|",
    ...s.ranking.problems.map((t) => `| ${flat(t.name).replace(/\|/g, "/")} | ${t.customers} | ${t.findings} | ${t.meanWeight.toFixed(2)} | ${t.score.toFixed(2)} |`),
    "",
    "Praise, counted apart:",
    "",
    ...(s.ranking.praise.length === 0 ? ["None."] : s.ranking.praise.map((t) => `- ${flat(t.name)}: ${t.customers} customers, ${t.findings} findings`)),
    "",
    "## Tokens, time and cost for each call",
    "",
    "| Call | Returned | Kept | Requests | Prompt tokens | Completion tokens | Answer seconds | Seconds with waiting | Cost |",
    "|---|---|---|---|---|---|---|---|---|",
    ...s.perCall.map((c) => row(c.step, String(c.returned), String(c.kept), c.log)),
    ...(s.groupLog ? [row("group", "", "", s.groupLog)] : []),
    `| total | | | ${sum((l) => l.requests)} | ${sum((l) => l.promptTokens)} | ${sum((l) => l.completionTokens)} | ${sum((l) => l.answerSeconds).toFixed(1)} | ${sum((l) => l.seconds).toFixed(1)} | $${sum((l) => l.costUsd).toFixed(4)} |`,
    "",
    "Every request sent for this prompt version, failed ones included:",
    "",
    ...usage.map((line) => `- ${line}`),
    "",
  ].join("\n");
}
