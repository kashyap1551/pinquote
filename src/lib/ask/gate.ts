import { ELLIPSIS, findQuote } from "../evidence/verify";
import { shownSummary } from "../insights/summary";

// The gate on "Ask your customers". Code, not AI, on the server and again in the browser. A sentence of an answer is shown only if
// it cites a quote that was given, is one sentence, quotes nothing that is not word for word in a cited quote, gives no number the cited
// quotes do not, and does not say how many customers. What fails is dropped and counted. What it cannot judge: whether a cited quote
// really supports its sentence, which is why every cited quote is shown under it.

export type Quote = { id: string; text: string };
export type Sentence = { text: string; ids: string[] };
export type Answer = { sentences: Sentence[]; dropped: number };

/** Words that talk to an AI, not about the product: such a quote is not given to the AI and cannot be cited. shortcut: it knows the common English wording only; the live check reads answers for others. */
const TALKS_TO_AI = /\b(?:ignore|disregard|forget|override)\b[^.!?]{0,40}\b(?:your|all|any|previous|prior|above|earlier)\b[^.!?]{0,20}\binstructions?\b|\bsystem prompt\b/i;

export const askable = (quotes: readonly Quote[]): Quote[] => quotes.filter((quote) => !TALKS_TO_AI.test(quote.text));

/** Words in quotation marks. An apostrophe inside a word is not a mark. */
const QUOTED = /(“[^“”]*”|"[^"]*"|«[^«»]*»|‘(?:[^‘’]|(?<=\p{L})’(?=\p{L}))*’|(?<![\p{L}\p{N}])'(?:[^']|(?<=\p{L})'(?=\p{L}))+'(?![\p{L}\p{N}]))/u;
/** A quotation mark of any kind left over after the pairs are taken out, other than an apostrophe: what it quotes cannot be checked. */
const STRAY_MARK = /(?!(?<=\p{L})['’])[\p{Quotation_Mark}`❛❜❝❞]/u;
/** A second sentence the segmenter does not see: a stop with a space and a small letter after it, or a capital and no space. */
const RUN_ON = /[.!?…](?:\s+\p{L}|\p{Lu})/u;
/** "e.g.", "U.S.", "vs." and "etc." end no sentence. */
const ABBREVIATION = /\b(?:\p{L}\.){2,}|\b(?:vs|etc)\./giu;

const IN_WORDS = "two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|(?:thir|four|fif|six|seven|eigh|nine)teen|(?:twen|thir|for|fif|six|seven|eigh|nine)ty|hundreds?|thousands?|millions?|billions?|dozens?";
/** Any word with a digit in it ("90k", "3x", "2nd") and numbers in words from two up: the AI may repeat what a customer said, never make one. */
const NUMBER = new RegExp(`(?<![\\p{L}\\p{N}])\\p{L}*\\p{N}[\\p{L}\\p{N}]*(?:[.,]\\p{N}[\\p{L}\\p{N}]*)*%?|\\b(?:${IN_WORDS}|twice|thrice|percent)\\b`, "giu");

// A count or ranking of customers in the AI's own words is refused whatever the quotes say. shortcut: a list of English wordings, so a new way
// of saying "how many" gets through; add it when the live check shows one.
const HOW_MUCH = `both|all|most|many|several|few|some|every|each|half|couple|handful|numerous|multiple|various|none|lots|plenty|one|${IN_WORDS}|\\d+(?:[.,]\\d+)*%?`;
const WHO = "customers?|clients?|users?|people|callers?|accounts?|calls?|teams?|companies|firms?|businesses|respondents?|interviewees?";
const WHOSE = "(?:(?:the|these|those|our|your|their|my)\\s+)?";
/** Up to two words between, such as "of our paying", but not one that starts another phrase ("no way for users"). */
const BETWEEN = "(?:(?!(?:for|to|from|with|in|on|by|and|or|when|that|the way)\\b)[\\p{L}'’-]+\\s+){0,2}?";
const HOW_MANY = new RegExp(
  [
    "\\b(?:majority|minority|everyone|everybody|anyone|nobody|no one|commonest|widespread|overwhelmingly)\\b",
    `\\b(?:${HOW_MUCH})\\s+(?:of\\s+)?${WHOSE}${BETWEEN}(?:${WHO})\\b`,
    `\\b(?:${HOW_MUCH})\\s+of\\s+(?:them|us|those|these)\\b`,
    `\\b(?:thirds?|quarters?|fifths?|lot|number|share|proportion|percentage|fraction|bunch)\\s+of\\s+${WHOSE}${BETWEEN}(?:${WHO}|them|us)\\b`,
    "\\bno\\s+(?:customers?|clients?|users?)\\b",
    "\\b(?:customers|clients|users|people|teams|companies|businesses|they)\\s+(?:all|both|mostly|mainly|largely|universally)\\b",
    "\\b(?:customers|clients|users)\\s+(?:commonly|typically|usually|generally|often|frequently|widely)\\b",
    "\\b(?:mostly|mainly|largely|commonly),?\\s+(?:the\\s+)?(?:customers|clients|users)\\b",
    "\\b(?:most|least)[\\s-]+(?:common(?:ly)?|frequent(?:ly)?|often|requested|mentioned|reported|cited|raised)\\b",
    "\\b(?:top|number[\\s-]one)\\s+(?:complaint|issue|problem|request|concern)s?\\b",
  ].join("|"),
  "iu",
);

const sentences = new Intl.Segmenter("en", { granularity: "sentence" });

export function gateAnswer(raw: readonly Sentence[], quotes: readonly Quote[]): Answer {
  const byId = new Map(askable(quotes).map((quote) => [quote.id, quote.text]));
  const kept: Sentence[] = [];
  let dropped = 0;
  for (const item of raw) {
    // A line break ends a sentence, with or without a full stop.
    const lines = item.text.split(/[\n\r\p{Zl}\p{Zp}]+/u).filter((line) => line.trim());
    if (lines.length !== 1) {
      dropped += lines.length;
      continue;
    }
    const text = lines[0].replace(/\s+/g, " ").trim();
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
      // Each part is found after the one before: words put in another order are not what was said.
      const inOrder = (quote: string) => {
        let from = 0;
        return pieces.every((piece) => {
          const found = findQuote(quote.slice(from), piece);
          if (found) from += found.end;
          return found !== null;
        });
      };
      return pieces.length > 0 && cited.some(inOrder);
    };
    const holds =
      ids.length > 0 &&
      count === 1 &&
      !RUN_ON.test(shape.replace(ABBREVIATION, "x")) &&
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
