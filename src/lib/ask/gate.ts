import { ELLIPSIS, findQuote } from "../evidence/verify";
import { shownSummary } from "../insights/summary";

// The gate on "Ask your customers". Code, not AI, on the server and again in the browser. A sentence of an answer is shown only if
// it cites a quote that was given, is one sentence, quotes nothing that is not word for word in a cited quote, gives no number the cited
// quotes do not, and does not say how many customers. What fails is dropped and counted. What it cannot judge: whether a cited quote
// really supports its sentence, which is why every cited quote is shown under it.

export type Quote = { id: string; text: string };
export type Sentence = { text: string; ids: string[] };
export type Answer = { sentences: Sentence[]; dropped: number };

/** Words in quotation marks. A straight single quote is not one: it is the apostrophe. */
const QUOTED = /(“[^“”]*”|"[^"]*"|«[^«»]*»|‘[^‘’]*’)/;
const STRAY_MARK = /["“”«»‘]/;
/** Digits, and numbers in words from two up: the AI may repeat a number a customer said, never make one. */
const NUMBER = /\b(?:\d+(?:[.,]\d+)*%?|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|(?:thir|four|fif|six|seven|eigh|nine)teen|(?:twen|thir|for|fif|six|seven|eigh|nine)ty|hundreds?|thousands?|millions?|dozens?|percent)\b/giu;
/** "most customers", "several of the calls": a count made by the AI, in words. */
const HOW_MANY = /\bmajority\b|\b(?:one|most|many|several|few|all|every|half)\s+(?:of\s+(?:the\s+|these\s+|your\s+)?)?(?:customers?|users?|people|calls?|teams?|companies)\b/iu;

const sentences = new Intl.Segmenter("en", { granularity: "sentence" });

export function gateAnswer(raw: readonly Sentence[], quotes: readonly Quote[]): Answer {
  const byId = new Map(quotes.map((quote) => [quote.id, quote.text]));
  const kept: Sentence[] = [];
  let dropped = 0;
  for (const item of raw) {
    const text = item.text.replace(/\s+/g, " ").trim();
    if (!text) continue;
    // Odd places hold the quoted words.
    const parts = text.split(QUOTED);
    // Quoted words may hold full stops of their own: each stands as one word, which ends a sentence only where its own words did.
    const shape = parts.map((part, i) => (i % 2 ? (/[.!?…].$/u.test(part) ? "x." : "x") : part)).join("");
    const count = [...sentences.segment(shape)].filter((s) => /[\p{L}\p{N}]/u.test(s.segment)).length;
    const own = parts.filter((_, i) => i % 2 === 0).join(" ");
    const ids = [...new Set(item.ids)].filter((id) => byId.has(id));
    const cited = ids.map((id) => byId.get(id)!);
    const said = (quoted: string) => {
      const pieces = quoted.slice(1, -1).split(ELLIPSIS).map((piece) => piece.trim().replace(/[.,;:!?]+$/, "")).filter(Boolean);
      return pieces.length > 0 && cited.some((quote) => pieces.every((piece) => findQuote(quote, piece)));
    };
    const holds =
      ids.length > 0 &&
      count === 1 &&
      parts.every((part, i) => (i % 2 ? said(part) : !STRAY_MARK.test(part))) &&
      !HOW_MANY.test(own) &&
      (own.match(NUMBER) ?? []).every((number) => cited.some((quote) => findQuote(quote, number)));
    if (!holds) {
      dropped += Math.max(count, 1);
      continue;
    }
    // The model's own words go through the pronoun gate; the customer's quoted words are left as said.
    kept.push({ text: parts.map((part, i) => (i % 2 ? part : shownSummary(part))).join(""), ids });
  }
  return { sentences: kept, dropped };
}
