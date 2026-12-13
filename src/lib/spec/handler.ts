import { z } from "zod";
import { askable } from "../ask/gate";
import { KINDS, SEVERITIES } from "../insights/types";
import { aiFailed, answer, door, readBody, refuse, takeRun, type Counter, type Deps } from "../live/handler";
import { MAX_QUOTES, MAX_THEME_NAME } from "../live/limits";
import { redactText } from "../transcript/redact";
import { gateSpec, SECTIONS, type Draft } from "./gate";
import { MAX_SPEC_TOKENS, SPEC_PROMPT_HASH, SPEC_SYSTEM, specAnswerSchema, specUser } from "./prompt";

// The spec drafter's route (PQ-27), through live mode's door. The AI is given the theme's name and its checked quotes with their ids,
// nothing else; what it sends back goes through the gate. Nothing is kept or written.

const MAX_BODY_CHARACTERS = 1_000_000;

const bodySchema = z.object({
  theme: z.string().trim().min(1).max(MAX_THEME_NAME),
  quotes: z
    .array(z.object({ id: z.string().min(1).max(20), kind: z.enum(KINDS), severity: z.enum(SEVERITIES).nullable(), text: z.string().min(1).max(20_000) }))
    .min(1)
    .max(MAX_QUOTES),
});

/** shortcut: drafts are counted apart from runs and questions, in this server's memory; keep the counts in one store once the site has traffic. */
const memory: Counter = { day: "", runs: 0 };

export async function handleSpec(request: Request, deps: Deps = {}): Promise<Response> {
  const open = door(request, deps, ["spec"]);
  if (open instanceof Response) return open;

  const body = await readBody(request, MAX_BODY_CHARACTERS, bodySchema);
  if (typeof body === "number") return refuse(body, "spec");
  // Redacted here too, whatever the browser sent.
  const clean = (text: string) => redactText(text).text;
  const usable = askable(body.data.quotes.map(({ id, text }) => ({ id, text: clean(text) })));
  // Praise is not a problem to specify, and a quote that talks to an AI is not given to one.
  const quotes = body.data.quotes
    .filter((quote) => quote.kind !== "praise")
    .flatMap((quote) => usable.filter((u) => u.id === quote.id).map((u) => ({ ...quote, text: u.text })));

  // The input gate: with no problem left to stand on there is nothing to draft, and nothing is spent.
  if (quotes.length === 0) return answer(200, { sections: Object.fromEntries(SECTIONS.map((s) => [s, []])) as unknown as Draft, dropped: 0 });
  if (!takeRun(open.env, deps.counter ?? memory, deps.now?.() ?? new Date())) return refuse(429, "daily_cap");

  try {
    const { data } = await open.provider().chat({
      step: "spec",
      promptHash: SPEC_PROMPT_HASH,
      system: SPEC_SYSTEM,
      user: specUser(clean(body.data.theme), quotes),
      schema: specAnswerSchema,
      maxCompletionTokens: MAX_SPEC_TOKENS,
    });
    const spec = gateSpec(data, quotes);
    // Counts only: no word of the draft.
    if (spec.dropped > 0) open.log(`spec outcome=claims_dropped dropped=${spec.dropped}`);
    return answer(200, spec);
  } catch (error) {
    return aiFailed(open.log, error);
  }
}
