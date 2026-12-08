// The pronoun gate. A summary must not guess the customer's gender, and the prompt asking for it was not enough: code holds the rule.
// Every summary goes through here before it is shown or scored. Quotes never do: they are the customer's own words.

const word = (list: string) => `(?<![\\p{L}\\p{N}_])(?:${list})(?![\\p{L}\\p{N}_])`;

/** "he", "she", "him", "her", "his" or "hers" as a whole word. */
export const GENDERED = new RegExp(word("he|she|him|her|his|hers"), "iu");
const EVERY = new RegExp(GENDERED.source, "giu");

// shortcut: "her" is "the customer" before nothing, punctuation or a word below, else "the customer's"; a word list misreads "her back office", so parse the sentence if real calls show such cases.
const NOT_WHOSE = new Set(
  [
    "and or but nor so yet than that if when whenever because since until while as", // joining words
    "to for with about at by from in into on onto over through after before up out off back", // prepositions
    "a an the this these those some any no more", // determiners
    "again too now then here there once", // adverbs
  ].join(" ").split(" "),
);
/** The next word, whole: "in-house" is one word, not "in". */
const NEXT_WORD = /^\s+["'“‘(]?([\p{L}\p{M}\p{N}\p{Sc}]+(?:[-'’][\p{L}\p{M}\p{N}]+)*)/u;
const SENTENCE_START = /(?:^|[.!?…])[\s"'“‘(]*$/u;

declare const gated: unique symbol;
/** A summary that has been through the gate. What a page or the results file holds is typed as this, so that tsc refuses any other. */
export type ShownSummary = string & { readonly [gated]: true };

export function shownSummary(summary: string): ShownSummary {
  return summary.replace(EVERY, (found: string, at: number, whole: string) => {
    const pronoun = found.toLowerCase();
    const next = NEXT_WORD.exec(whole.slice(at + found.length))?.[1].toLowerCase();
    const whose = pronoun === "his" || pronoun === "hers" || (pronoun === "her" && next !== undefined && !NOT_WHOSE.has(next));
    const capital = found[0] !== pronoun[0] && SENTENCE_START.test(whole.slice(0, at));
    return `${capital ? "The" : "the"} customer${whose ? "'s" : ""}`;
  }) as ShownSummary;
}
