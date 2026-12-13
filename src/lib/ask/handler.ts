import { z } from "zod";
import { aiFailed, answer, door, readBody, refuse, takeRun, type Counter, type Deps } from "../live/handler";
import { MAX_QUESTION, MAX_QUOTES } from "../live/limits";
import { redactText } from "../transcript/redact";
import { askable, gateAnswer } from "./gate";
import { ASK_PROMPT_HASH, ASK_SYSTEM, askAnswerSchema, askUser, MAX_ASK_TOKENS } from "./prompt";

// "Ask your customers": one question over the visitor's checked quotes, through live mode's door. The AI is given the question and the
// quotes with their ids, nothing else; what it sends back goes through the gate. Nothing is kept or written.

const MAX_BODY_CHARACTERS = 1_000_000;

const question = z.string().trim().min(1).max(MAX_QUESTION);
const bodySchema = z.object({
  question,
  /** The question before this one: there is at most one, so a follow-up cannot have a follow-up. */
  previous: question.optional(),
  quotes: z
    .array(z.object({ id: z.string().min(1).max(20), text: z.string().min(1).max(20_000) }))
    .min(1)
    .max(MAX_QUOTES),
});

/** shortcut: questions are counted apart from runs, in this server's memory, because the two routes need not share one; keep both counts in one store once the site is online and has traffic. */
const memory: Counter = { day: "", runs: 0 };

export async function handleAsk(request: Request, deps: Deps = {}): Promise<Response> {
  const open = door(request, deps, ["ask"]);
  if (open instanceof Response) return open;

  const body = await readBody(request, MAX_BODY_CHARACTERS, bodySchema);
  if (typeof body === "number") return refuse(body, "question");
  // Redacted here too, whatever the browser sent.
  const clean = (text: string) => redactText(text).text;
  const quotes = askable(body.data.quotes.map(({ id, text }) => ({ id, text: clean(text) })));
  const previous = body.data.previous === undefined ? undefined : clean(body.data.previous);

  // With no quote left to stand on there is nothing to ask.
  if (quotes.length === 0) return answer(200, { sentences: [], dropped: 0 });
  if (!takeRun(open.env, deps.counter ?? memory, deps.now?.() ?? new Date())) return refuse(429, "daily_cap");

  try {
    const { data } = await open.provider().chat({
      step: "ask",
      promptHash: ASK_PROMPT_HASH,
      system: ASK_SYSTEM,
      user: askUser(clean(body.data.question), previous, quotes),
      schema: askAnswerSchema,
      maxCompletionTokens: MAX_ASK_TOKENS,
    });
    const gated = gateAnswer(data.sentences, quotes);
    // Counts only: no word of the question or the answer.
    if (gated.sentences.length === 0 && gated.dropped > 0) open.log(`ask outcome=nothing_held dropped=${gated.dropped}`);
    return answer(200, gated);
  } catch (error) {
    return aiFailed(open.log, error);
  }
}
