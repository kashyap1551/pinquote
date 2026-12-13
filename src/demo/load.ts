import { cleanGrouping, findingSchema, groupingSchema } from "../lib/ai/schemas";
import { gateAnswer, type Answer } from "../lib/ask/gate";
import { readFixtures } from "../lib/day0/key";
import { prepare } from "../lib/day0/pipeline";
import { verifyFindings } from "../lib/evidence/verify";
import { shownSummary } from "../lib/insights/summary";
import { gateSpec, type Spec } from "../lib/spec/gate";
import prepared from "./ask.json";
import saved from "./data.json";
import drafted from "./specs.json";
import type { DemoFinding, DemoModel } from "./view";

// The demo's model, made at build or test time (it reads the call files). data.json holds only what the model sent: here the calls go through the input
// gate and redaction, every quote goes through the quote check, and a finding whose quote is not found is left out. No AI call and no network.

export type Saved = typeof saved;

export function loadDemo(data: Saved = saved): DemoModel & { dropped: string[]; examples: { question: string; answer: Answer }[]; specs: { theme: string; spec: Spec }[] } {
  // The key is read for the customers' names and tags only. What it plants never reaches the page.
  const { calls } = readFixtures();
  const transcripts = prepare(calls);
  const customers = calls.map((c) => ({ id: c.id, name: c.customer, tags: { plan: c.tags.plan, country: c.tags.country } }));
  const region = new Intl.DisplayNames(["en"], { type: "region" });

  const findings: DemoFinding[] = [];
  const dropped: string[] = [];
  for (const { id: callId, transcript } of transcripts) {
    const own = data.calls.find((c) => c.id === callId)?.findings ?? [];
    const checked = verifyFindings(
      own.map((f) => ({ id: f.id, ...findingSchema.parse(f) })),
      transcript.lines,
    );
    for (const { id, kind, severity, summary, quote, lines } of checked.kept) findings.push({ id, customerId: callId, kind, severity, summary: shownSummary(summary), quote, lines });
    dropped.push(...checked.dropped.map((d) => d.finding.id));
  }

  const grouping = cleanGrouping(
    groupingSchema.parse({ themes: data.themes }),
    findings.map((f) => f.id),
  );
  const quotes = findings.map((f) => ({ id: f.id, text: f.quote }));
  return {
    customers,
    countries: Object.fromEntries(customers.map((c) => [c.tags.country, region.of(c.tags.country) ?? c.tags.country])),
    findings,
    themes: grouping.themes,
    ungrouped: grouping.missing,
    calls: Object.fromEntries(transcripts.map((t) => [t.id, t.transcript.lines])),
    dropped,
    // The prepared answers go through the gate a live answer goes through, against the quotes shown here.
    examples: prepared.examples.map(({ question, sentences }) => ({ question, answer: gateAnswer(sentences, quotes) })),
    // So do the prepared spec drafts.
    specs: drafted.specs.map(({ theme, ...sections }) => ({ theme, spec: gateSpec(sections, quotes) })),
  };
}
