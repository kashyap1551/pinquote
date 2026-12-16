import type { Line } from "../transcript/parse";

// The quote check. Code, not AI: a finding is kept only if its quote stands in the customer's own lines that it names. Differences that
// carry no meaning are ignored (case, spacing, kinds of quote marks and dashes, characters of no width). Nothing else is.
// A quote may also be in parts, from several of those lines or from several places in one: each part is checked the same way.
// A kept finding carries the transcript's own words, not the model's copy of them, and only the lines that hold them.

export type Claimed = { quote: string; lines: readonly string[] };

export type DropReason = "too_short" | "not_found" | "wrong_lines" | "interviewer_words";

export type Kept<T> = Omit<T, "quote" | "lines"> & { quote: string; lines: string[]; claimed: Claimed };

export type Verification<T> = { kept: Kept<T>[]; dropped: { finding: T; reason: DropReason }[]; dropRate: number };

/** The normalised text, and for each of its characters where it began and ended in the original. */
type Mapped = { text: string; from: number[]; to: number[] };

const segmenter = new Intl.Segmenter("en", { granularity: "grapheme" });

function mapText(original: string): Mapped {
  let text = "";
  const from: number[] = [];
  const to: number[] = [];
  const push = (char: string, start: number, end: number) => {
    text += char;
    for (let i = 0; i < char.length; i++) {
      from.push(start);
      to.push(end);
    }
  };
  const pop = () => {
    text = text.slice(0, -1);
    from.pop();
    to.pop();
  };
  for (const { segment, index } of segmenter.segment(original)) {
    const end = index + segment.length;
    const plain = segment
      // Quote marks first: the next step would take some of them apart.
      .replace(/[‘’‚‛′‵`´]/g, "'")
      .replace(/[“”„‟″‶«»]/g, '"')
      .normalize("NFKC")
      .replace(/[\u00ad\u200b-\u200f\u2060\ufeff]/g, "")
      .replace(/[‐-―−﹘﹣]/g, "-")
      .toLowerCase();
    for (const char of plain) {
      if (/\s/.test(char)) {
        // One space for any run of space, none at the start and none after a dash: "10 - 20" and "10-20" are one thing.
        if (text && !text.endsWith(" ") && !text.endsWith("-")) push(" ", index, end);
        continue;
      }
      if (char === "-" && text.endsWith(" ")) pop();
      push(char, index, end);
    }
  }
  while (text.endsWith(" ")) pop();
  return { text, from, to };
}

export const normalize = (text: string): string => mapText(text).text;

/** A quote shorter than this proves nothing, unless it holds a number ("$19"). */
const MIN_LENGTH = 8;
const MIN_LENGTH_WITH_NUMBER = 2;

export function isLongEnough(quote: string): boolean {
  const q = normalize(quote);
  return q.length >= MIN_LENGTH || (q.length >= MIN_LENGTH_WITH_NUMBER && /\p{N}/u.test(q));
}

// Letters of scripts that put spaces between words, and digits.
const WORD = /[\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}\p{N}]/u;
const DIGIT = /\p{N}/u;

/**
 * Where the quote stands in the text, as offsets of the original, or null. It must not cut a word or a number in two:
 * "$1" is not found in "$10" or "$1.50", and "5 users" is not found in "15 users".
 */
export function findQuote(original: string, quote: string): { start: number; end: number } | null {
  const { text, from, to } = mapText(original);
  const wanted = normalize(quote);
  if (!wanted) return null;
  const first = wanted[0];
  const last = wanted[wanted.length - 1];
  for (let at = text.indexOf(wanted); at !== -1; at = text.indexOf(wanted, at + 1)) {
    const end = at + wanted.length;
    const before = text[at - 1] ?? "";
    const after = text[end] ?? "";
    const cutsStart = (WORD.test(first) && WORD.test(before)) || (DIGIT.test(first) && /[.,]/.test(before) && DIGIT.test(text[at - 2] ?? ""));
    const cutsEnd = (WORD.test(last) && WORD.test(after)) || (DIGIT.test(last) && /[.,]/.test(after) && DIGIT.test(text[end + 1] ?? ""));
    if (!cutsStart && !cutsEnd) return { start: from[at], end: to[end - 1] };
  }
  return null;
}

/** "L12", "l12", "[L12]" and "12" name line 12. Null for anything else. */
export function lineNumber(id: string): number | null {
  const m = /^\s*\[?\s*[Ll]?(\d+)\s*\]?\s*$/.exec(id);
  return m ? Number(m[1]) : null;
}

/** Lines that follow one another in the transcript, grouped: a whole quote may run over such a group, never over a gap. */
function runs(lines: readonly Line[]): Line[][] {
  const out: Line[][] = [];
  for (const line of lines) {
    const last = out[out.length - 1];
    if (last && lineNumber(line.id) === lineNumber(last[last.length - 1].id)! + 1) last.push(line);
    else out.push([line]);
  }
  return out;
}

function findIn(run: readonly Line[], quote: string): { quote: string; lines: string[] } | null {
  const joined = run.map((line) => line.text).join("\n");
  const found = findQuote(joined, quote);
  if (!found) return null;
  const lines: string[] = [];
  let at = 0;
  for (const line of run) {
    if (at < found.end && at + line.text.length > found.start) lines.push(line.id);
    at += line.text.length + 1;
  }
  return { quote: joined.slice(found.start, found.end).replace(/\n/g, " "), lines };
}

function firstFound(groups: readonly Line[][], quote: string): { quote: string; lines: string[] } | null {
  for (const group of groups) {
    const found = findIn(group, quote);
    if (found) return found;
  }
  return null;
}

/** Where a quote in parts is split, and what joins the parts of a quote that is shown. */
export const ELLIPSIS = /…|\.{3,}/;
export const PART_JOIN = " … ";

type Part = { text: string; line: string };

/** The parts marked by the model, each found after the one before: later in the same line, or in a later line. */
function markedParts(named: readonly Line[], quote: string): Part[] | null {
  const parts: Part[] = [];
  let i = 0;
  let from = 0;
  for (const wanted of quote.split(ELLIPSIS).map((part) => part.trim()).filter(Boolean)) {
    let found: { start: number; end: number } | null = null;
    for (; i < named.length; i++, from = 0) {
      found = findQuote(named[i].text.slice(from), wanted);
      if (found) break;
    }
    if (!found) return null;
    parts.push({ text: named[i].text.slice(from + found.start, from + found.end), line: named[i].id });
    from += found.end;
  }
  return parts;
}

/** No mark: line by line, the longest start of what is left that stands in that line. */
function unmarkedParts(named: readonly Line[], quote: string): Part[] | null {
  // shortcut: a part ends only at a space, so a quote in parts in a script without spaces is dropped; revisit when other languages are accepted.
  let words = quote.trim().split(/\s+/);
  const parts: Part[] = [];
  for (const line of named) {
    for (let count = words.length; count > 0; count--) {
      const found = findQuote(line.text, words.slice(0, count).join(" "));
      if (!found) continue;
      parts.push({ text: line.text.slice(found.start, found.end), line: line.id });
      words = words.slice(count);
      break;
    }
  }
  return words.length === 0 ? parts : null;
}

/** The quote as parts of the named customer lines, in their order, each long enough to prove something. Or null. */
function findParts(named: readonly Line[], quote: string): { quote: string; lines: string[] } | null {
  const parts = ELLIPSIS.test(quote) ? markedParts(named, quote) : unmarkedParts(named, quote);
  if (!parts?.length || !parts.every((part) => isLongEnough(part.text))) return null;
  return { quote: parts.map((part) => part.text).join(PART_JOIN), lines: [...new Set(parts.map((part) => part.line))] };
}

export type QuotePart = { quote: string; lines: string[] };

/**
 * A kept quote as the pieces to show (PQ-50): one when it stands whole in its lines, else its parts, each found again in the customer's own
 * line that holds it. A whole quote is tried first, so that the speaker's own "…" never splits one.
 */
export function quoteParts(call: readonly Line[], { quote, lines }: { quote: string; lines: readonly string[] }): QuotePart[] {
  const named = call.filter((line) => line.role === "customer" && lines.includes(line.id));
  const whole = firstFound(runs(named), quote);
  if (whole) return [whole];
  const parts = markedParts(named, quote);
  // No page can reach this: every quote shown has passed the check. Words that are not found are never shown as if they were.
  if (!parts?.length) throw new Error("a kept quote is not in its lines");
  return parts.map((part) => ({ quote: part.text, lines: [part.line] }));
}

function check(claim: Claimed, lines: readonly Line[]): { found: { quote: string; lines: string[] } } | { reason: DropReason } {
  if (!isLongEnough(claim.quote)) return { reason: "too_short" };
  const named = new Set(claim.lines.map(lineNumber));
  const isNamed = (line: Line) => named.has(lineNumber(line.id));
  const customer = lines.filter((line) => line.role === "customer");
  const interviewer = lines.filter((line) => line.role === "interviewer");

  const namedCustomer = customer.filter(isNamed);
  const found = firstFound(runs(namedCustomer), claim.quote) ?? findParts(namedCustomer, claim.quote);
  if (found) return { found };
  if (firstFound(runs(interviewer.filter(isNamed)), claim.quote)) return { reason: "interviewer_words" };
  if (firstFound(runs(customer), claim.quote)) return { reason: "wrong_lines" };
  if (firstFound(runs(interviewer), claim.quote)) return { reason: "interviewer_words" };
  return { reason: "not_found" };
}

export function verifyFindings<T extends Claimed>(findings: readonly T[], lines: readonly Line[]): Verification<T> {
  const kept: Kept<T>[] = [];
  const dropped: Verification<T>["dropped"] = [];
  for (const finding of findings) {
    const result = check(finding, lines);
    if ("reason" in result) dropped.push({ finding, reason: result.reason });
    else kept.push({ ...finding, ...result.found, claimed: { quote: finding.quote, lines: [...finding.lines] } });
  }
  return { kept, dropped, dropRate: findings.length === 0 ? 0 : dropped.length / findings.length };
}
