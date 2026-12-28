import type { Line, Transcript } from "./parse";

// Removes email addresses and phone numbers before anything goes to an AI. Line by line, so that no line number moves. Code, not AI.
// It finds written forms only: an address or a number said out in words ("maya at example dot com") is not found.
// shortcut: a number of fewer than 8 digits with no "+" (bar "123-4567") and one split by "/" are not found, so the page tells the visitor to read
// the lines before sending; widen the pattern, with its false finds measured, before real calls from places that write numbers so.

/** DRAFT wording. */
export const EMAIL_REMOVED = "[email removed]";
export const PHONE_REMOVED = "[phone removed]";

// The part before the "@" has 64 characters at most, by the rule for addresses: without a limit one endless word freezes the page.
const EMAIL = /[\p{L}\p{N}._%+-]{1,64}@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)*\.\p{L}{2,}/gu;
// A run of digits with the marks people write inside a phone number. It must not start or end inside a word.
const NUMBER_RUN = /(?<![\p{L}\p{N}])(?:\+\s?)?(?:\(\d{1,5}\)|\d)(?:[  .()-]{0,2}\d){5,}(?![\p{L}\p{N}])/gu;

const NOT_PHONES: readonly RegExp[] = [
  /^\d{4}[-.]\d{1,2}[-.]\d{1,2}$/, // 2026-11-02
  /^\d{1,2}[-.]\d{1,2}[-.]\d{4}$/, // 02.11.2026
  /^(?:19|20)\d{2}\s?-\s?(?:19|20)\d{2}$/, // 2024 - 2025
  /^\d{1,3}(?:[ .]\d{3})*[ .]000$/, // a round amount: 10 000 000
];

function isPhone(run: string): boolean {
  if (NOT_PHONES.some((pattern) => pattern.test(run))) return false;
  const digits = run.replace(/\D/g, "").length;
  if (digits > 15) return false;
  if (run.startsWith("+")) return digits >= 7;
  return digits >= 8 || /^\d{3}-\d{4}$/.test(run);
}

export type Redaction = { text: string; emails: number; phones: number };

export function redactText(text: string): Redaction {
  let emails = 0;
  let phones = 0;
  const cleaned = text
    .replace(EMAIL, () => {
      emails++;
      return EMAIL_REMOVED;
    })
    .replace(NUMBER_RUN, (run) => {
      if (!isPhone(run)) return run;
      phones++;
      return PHONE_REMOVED;
    });
  return { text: cleaned, emails, phones };
}

/** A file's name as a report shows it (PQ-88): of a phone number the last three digits stay, so that the chat can be found, and no address. */
export const fileShown = (name: string): string => redactText(name.replace(NUMBER_RUN, (run) => (isPhone(run) ? `…${run.replace(/\D/g, "").slice(-3)}` : run))).text;

/** The same transcript with every address and number removed. A speaker shown by an address or a number is called "Speaker 1", "Speaker 2", ... */
export function redactTranscript(transcript: Transcript): { transcript: Transcript; emails: number; phones: number } {
  let emails = 0;
  let phones = 0;
  // The new name must be no one else's: two speakers with one name would give the interviewer's lines to the customer.
  const taken = new Set(transcript.speakers);
  const names = new Map(
    transcript.speakers.map((speaker, i) => {
      const found = redactText(speaker);
      if (found.emails + found.phones === 0) return [speaker, speaker] as const;
      let n = i + 1;
      while (taken.has(`Speaker ${n}`)) n++;
      taken.add(`Speaker ${n}`);
      return [speaker, `Speaker ${n}`] as const;
    }),
  );
  const lines = transcript.lines.map((line): Line => {
    const found = redactText(line.text);
    emails += found.emails;
    phones += found.phones;
    return { ...line, speaker: names.get(line.speaker)!, text: found.text };
  });
  const customer = transcript.customer === null ? null : names.get(transcript.customer)!;
  const warnings = transcript.warnings.map((warning) => redactText(warning).text);
  return { transcript: { ...transcript, lines, speakers: transcript.speakers.map((s) => names.get(s)!), customer, warnings }, emails, phones };
}
