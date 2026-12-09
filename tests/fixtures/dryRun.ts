import { readSetB } from "../../src/lib/day0/key";
import { prepare } from "../../src/lib/day0/pipeline";
import perfect from "./day0-answers.json";

// Made-up answers for the live check's dry run and its tests, by step: the perfect answers written by hand for the 12 invented calls, set B's
// key read back as answers, and one plain sentence for the question. They show that the command works, and nothing about any AI.

export function dryAnswers(): Record<string, unknown> {
  const setB = readSetB();
  const apart = prepare(setB.calls);
  const textOf = (call: string, line: string) => apart.find((c) => c.id === call)!.transcript.lines.find((l) => l.id === line)!.text;
  const main = Object.entries(perfect.extractions).map(([id, findings]) => [`extract-${id}`, { findings }] as const);
  const others = setB.key.calls.map((call) => {
    const findings = call.planted.map((p) => ({ kind: p.kind, summary: `The customer spoke of ${p.theme}.`, quote: p.lines.map((l) => textOf(call.id, l)).join(" … "), lines: p.lines, severity: p.severity }));
    return [`extract-${call.id}`, { findings }] as const;
  });
  return structuredClone({
    ...Object.fromEntries([...main, ...others]),
    group: perfect.grouping,
    ask: { sentences: [{ text: "The customer reports a problem with the bank feed.", ids: [perfect.grouping.themes.find((t) => /bank/i.test(t.name))!.finding_ids[0]] }] },
  });
}
