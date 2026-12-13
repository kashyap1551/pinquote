import { DEMO, SPEC } from "../app/wording";
import { SECTIONS, type Section, type Spec } from "../lib/spec/gate";
import { md } from "./brief";
import type { DemoModel, ProblemView } from "./view";

// A draft spec as Markdown (PQ-27). Under every claim, the quotes it cites as the page holds them, never the AI's copy.
// Who asked is code's: the theme's different customers.

/** The page's order: who asked comes second, between the AI's problem and the rest. */
export const SPEC_ORDER: readonly (Section | "who")[] = [SECTIONS[0], "who", ...SECTIONS.slice(1)];

/** The theme's customers, each with plan and country where they are known. */
export function whoAsked(model: DemoModel, theme: ProblemView): string[] {
  return model.customers
    .filter((c) => theme.customerIds.includes(c.id))
    .map((c) => [c.name, c.tags.plan, model.countries[c.tags.country]].filter(Boolean).join(", "));
}

/** `byline`: who wrote the claims. */
export function specMarkdown(model: DemoModel, theme: ProblemView, spec: Spec, byline: string): string {
  const findings = new Map(theme.items.map((f) => [f.id, f]));
  const names = new Map(model.customers.map((c) => [c.id, c.name]));
  const claims = (section: Section) =>
    spec.sections[section].length === 0
      ? [SPEC.nothing, ""]
      : spec.sections[section].flatMap((claim) => [
          md(claim.text),
          "",
          ...claim.ids.flatMap((id) => {
            const f = findings.get(id)!;
            return [`> "${md(f.quote)}"`, ">", `> ${md(names.get(f.customerId)!)}, ${DEMO.lines(f.lines)}`, ""];
          }),
        ]);
  return [
    `# ${SPEC.title(md(theme.name))}`,
    "",
    `${byline} ${SPEC.check}`,
    "",
    ...SPEC_ORDER.flatMap((section) => [
      `## ${SPEC.sections[section]}`,
      "",
      ...(section === "who" ? [SPEC.asked(theme.customers), "", ...whoAsked(model, theme).map((who) => `- ${md(who)}`), ""] : claims(section)),
    ]),
    ...(spec.dropped > 0 ? [SPEC.dropped(spec.dropped), ""] : []),
  ].join("\n");
}
