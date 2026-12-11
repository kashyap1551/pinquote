import { z } from "zod";
import type { DemoFinding, ProblemView } from "../demo/view";
import { MAX_THEME_NAME } from "../lib/live/limits";
import { gateSpec, type Spec } from "../lib/spec/gate";
import { redactText } from "../lib/transcript/redact";

// The spec drafter in the browser: what is sent, and the draft held to the gate once more.

/** The theme's name and its checked quotes with their ids, kinds and severities. Nothing else: no name, plan, country or mark. */
export const specBody = (theme: ProblemView): string =>
  JSON.stringify({
    theme: redactText(theme.name).text.slice(0, MAX_THEME_NAME),
    quotes: theme.items.map((f) => ({ id: f.id, kind: f.kind, severity: f.severity, text: f.quote })),
  });

const claims = z.array(z.object({ text: z.string(), ids: z.array(z.string()) }));
const specSchema = z.object({
  sections: z.object({ problem: claims, stories: claims, metric: claims, risks: claims, questions: claims }),
  dropped: z.number().int().nonnegative(),
});

/** A draft against the quotes this browser shows for the theme: what no longer stands on one of them is left out and counted. */
export function holdSpec(spec: Spec, findings: readonly DemoFinding[]): Spec {
  const again = gateSpec(
    spec.sections,
    findings.map((f) => ({ id: f.id, text: f.quote })),
  );
  return { sections: again.sections, dropped: spec.dropped + again.dropped };
}

/** The server's answer. */
export const readSpec = (body: unknown): Spec => specSchema.parse(body);
