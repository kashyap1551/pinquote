// The pronoun gate. A summary must not guess the customer's gender, and the prompt asking for it was not enough: code holds the rule.
// Every summary goes through here before it is shown or scored. Quotes never do: they are the customer's own words.

const word = (list: string) => `(?<![\\p{L}\\p{N}_])(?:${list})(?![\\p{L}\\p{N}_])`;

/** "he", "she", "him", "her", "his" or "hers" as a whole word. */
export const GENDERED = new RegExp(word("he|she|him|her|his|hers"), "iu");
const EVERY = new RegExp(GENDERED.source, "giu");

// shortcut: "her" before any word is read as "whose", so "confused her and left" comes out wrong ("the customer's and"); tell the two apart by the word that follows if the reviewer asks.
const WORD_NEXT = /^\s+["'“‘(]?[\p{L}\p{N}\p{Sc}]/u;
const SENTENCE_START = /(?:^|[.!?…])[\s"'“‘(]*$/u;

declare const gated: unique symbol;
/** A summary that has been through the gate. What a page or the results file holds is typed as this, so that tsc refuses any other. */
export type ShownSummary = string & { readonly [gated]: true };

export function shownSummary(summary: string): ShownSummary {
  return summary.replace(EVERY, (found: string, at: number, whole: string) => {
    const pronoun = found.toLowerCase();
    const whose = pronoun === "his" || pronoun === "hers" || (pronoun === "her" && WORD_NEXT.test(whole.slice(at + found.length)));
    const capital = found[0] !== pronoun[0] && SENTENCE_START.test(whole.slice(0, at));
    return `${capital ? "The" : "the"} customer${whose ? "'s" : ""}`;
  }) as ShownSummary;
}
