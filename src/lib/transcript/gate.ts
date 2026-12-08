import { parseTranscript, type Transcript } from "./parse";

// The input gate: is this a conversation? What it refuses never goes to the AI. Code, not AI.

export const MIN_SPEAKERS = 2;
export const MIN_TURNS = 10;
export const MAX_CHARACTERS = 60_000;
/** A name that comes up once is not counted as a speaker, so that a list of "label: value" lines is not taken for a call. */
export const MIN_TURNS_PER_SPEAKER = 2;

export type RefusalReason = "too_long" | "too_few_speakers" | "too_few_turns";

/** DRAFT wording. */
export const REFUSALS: Record<RefusalReason, string> = {
  too_long: "This text is over 60,000 characters. Shorten it, for example by leaving out the small talk.",
  too_few_speakers: 'This does not look like a conversation: we need at least two people who each speak more than once, written as "Name: words".',
  too_few_turns: "This conversation is too short: we need at least 10 turns between the speakers.",
};

export type Gate = { ok: true; transcript: Transcript } | { ok: false; reason: RefusalReason; message: string };

const refuse = (reason: RefusalReason): Gate => ({ ok: false, reason, message: REFUSALS[reason] });

/** A turn is one speaker's stretch: lines of the same speaker one after another are one turn. */
export function countTurns(transcript: Transcript): { speaker: string }[] {
  return transcript.lines.filter((line, i) => line.speaker !== transcript.lines[i - 1]?.speaker);
}

/** The characters a call takes once it is in lines, written as "Name: words": never more than the text it was read from. */
export const sizeOf = (lines: readonly { speaker: string; text: string }[]): number => lines.map((line) => `${line.speaker}: ${line.text}`).join("\n").length;

export function checkInput(input: string, options: { customer?: string } = {}): Gate {
  if (input.length > MAX_CHARACTERS) return refuse("too_long");
  return checkTranscript(parseTranscript(input, options));
}

/** The gate for a call that is already in lines, as the server gets it. */
export function checkTranscript(transcript: Transcript): Gate {
  if (sizeOf(transcript.lines) > MAX_CHARACTERS) return refuse("too_long");
  const turns = countTurns(transcript);
  const speakers = transcript.speakers.filter((speaker) => turns.filter((turn) => turn.speaker === speaker).length >= MIN_TURNS_PER_SPEAKER);
  if (speakers.length < MIN_SPEAKERS) return refuse("too_few_speakers");
  if (turns.length < MIN_TURNS) return refuse("too_few_turns");
  return { ok: true, transcript };
}
