import { gateAnswer, type Quote, type Sentence } from "../ask/gate";

// The gate on a draft spec (PQ-27). Code, not AI, on the server and again in the browser. Every claim is held to what a sentence of an
// "Ask" answer is held to (ask/gate.ts): it must cite a quote that was given, be one sentence, quote nothing that is not word for word
// there, give no number the quotes do not, and not say how many customers. What fails is dropped and counted.

export const SECTIONS = ["problem", "stories", "metric", "risks", "questions"] as const;
export type Section = (typeof SECTIONS)[number];

export type Draft = Record<Section, Sentence[]>;
/** A draft that has been through the gate. */
export type Spec = { sections: Draft; dropped: number };

/** One page: no section holds more. */
export const MAX_CLAIMS = 3;

export function gateSpec(draft: Draft, quotes: readonly Quote[]): Spec {
  let dropped = 0;
  const sections = Object.fromEntries(
    SECTIONS.map((section) => {
      const checked = gateAnswer(draft[section], quotes);
      dropped += checked.dropped;
      return [section, checked.sentences.slice(0, MAX_CLAIMS)];
    }),
  ) as Draft;
  return { sections, dropped };
}
