import { z } from "zod";
import type { DemoFinding } from "../demo/view";
import { gateAnswer, type Answer, type Quote } from "../lib/ask/gate";
import { redactText } from "../lib/transcript/redact";

// "Ask your customers" in the browser: what is sent, and the answer held to the gate once more.

const quotesOf = (findings: readonly DemoFinding[]): Quote[] => findings.map((finding) => ({ id: finding.id, text: finding.quote }));

/** The question, the one before it when this is the follow-up, and the checked quotes with their ids. Nothing else: no name, plan, country or mark. */
export const askBody = (question: string, previous: string | null, findings: readonly DemoFinding[]): string =>
  JSON.stringify({
    question: redactText(question).text,
    ...(previous === null ? {} : { previous: redactText(previous).text }),
    quotes: quotesOf(findings),
  });

const answerSchema = z.object({ sentences: z.array(z.object({ text: z.string(), ids: z.array(z.string()) })), dropped: z.number().int().nonnegative() });

/** The server's answer, gated again against the quotes this browser holds. */
export function checkAnswer(body: unknown, findings: readonly DemoFinding[]): Answer {
  const sent = answerSchema.parse(body);
  const again = gateAnswer(sent.sentences, quotesOf(findings));
  return { sentences: again.sentences, dropped: sent.dropped + again.dropped };
}
