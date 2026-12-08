import type { Line, Transcript } from "./parse";

// Removes email addresses and phone numbers before anything goes to an AI. Line by line, so that no line number moves. Code, not AI.
// It finds written forms only: an address or a number said out in words ("maya at example dot com") is not found.

/** DRAFT wording. */
export const EMAIL_REMOVED = "[email removed]";
export const PHONE_REMOVED = "[phone removed]";

const EMAIL = /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)*\.\p{L}{2,}/gu;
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

/** The same transcript with every address and number removed. A speaker shown by an address or a number is called "Speaker 1", "Speaker 2", ... */
export function redactTranscript(transcript: Transcript): { transcript: Transcript; emails: number; phones: number } {
  let emails = 0;
  let phones = 0;
  const names = new Map(
    transcript.speakers.map((speaker, i) => {
      const found = redactText(speaker);
      return [speaker, found.emails + found.phones > 0 ? `Speaker ${i + 1}` : speaker] as const;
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
