// Reads a call transcript into numbered lines (L1, L2, ...). Code, not AI. Three formats: plain text with "Name: words" turns, WebVTT and SRT.
// In plain text each "Name: words" line is one numbered line. In WebVTT and SRT the cues of one speaker, one after another, are joined into one line.

export type Role = "interviewer" | "customer";

export type Line = { id: string; speaker: string; role: Role; text: string; start?: string; end?: string };

export type Format = "text" | "vtt" | "srt";

export type Transcript = {
  format: Format;
  lines: Line[];
  /** In the order they first speak. */
  speakers: string[];
  /** The speaker whose words count, or null when there is only one speaker or none. */
  customer: string | null;
  warnings: string[];
};

/** How one line of a call is written for the model, and shown to the visitor before it is sent. Part of the prompt: changing it changes its hash. */
export const promptLine = (line: Line): string => `${line.id} [${line.role}] ${line.speaker}: ${line.text}`;

export class UnknownSpeakerError extends Error {
  constructor(
    readonly speaker: string,
    readonly speakers: string[],
  ) {
    super(`No one called "${speaker}" speaks in this call. The speakers are: ${speakers.join(", ") || "none"}.`);
    this.name = "UnknownSpeakerError";
  }
}

/** DRAFT wording. */
export const defaultCustomerWarning = (speaker: string) => `We took "${speaker}" to be the customer, because they did not speak first. Check this before reading the findings.`;

type Turn = { speaker: string; text: string; start?: string; end?: string };

// A name: starts with a letter, is short, and holds none of the marks of a sentence.
const NAMED = /^(\p{L}[^:?!;,"“”<>]{0,39}):(?:\s+|$)(.*)$/u;
const MAX_NAME_WORDS = 5;
const CLOCK = /^[[(]?(\d{1,2}:\d{2}(?::\d{2})?(?:[.,]\d{1,3})?)[\])]?\s+/;
// Labels that head a saved file and are not people. They are skipped before the first turn only.
const HEADER_LABELS = new Set(["date", "time", "title", "meeting", "attendees", "participants", "duration", "subject", "recording", "transcript", "location"]);
const TIMING = /^(\d{1,2}:\d{2}(?::\d{2})?[.,]\d{1,3})\s*-->\s*(\d{1,2}:\d{2}(?::\d{2})?[.,]\d{1,3})/;

function named(text: string): { speaker: string; words: string } | null {
  const m = NAMED.exec(text);
  if (!m) return null;
  const speaker = m[1].trim();
  if (speaker.split(/\s+/).length > MAX_NAME_WORDS) return null;
  return { speaker, words: m[2].trim() };
}

const join = (a: string, b: string) => (a && b ? `${a} ${b}` : a || b);

export function detectFormat(input: string): Format {
  const text = input.replace(/^\uFEFF/, "").trimStart();
  if (text.startsWith("WEBVTT")) return "vtt";
  return text.split(/\r\n?|\n/).some((line) => TIMING.test(line.trim())) ? "srt" : "text";
}

function textTurns(rows: string[]): Turn[] {
  const turns: Turn[] = [];
  for (const row of rows) {
    let line = row.trim();
    if (!line) continue;
    const clock = CLOCK.exec(line);
    if (clock) line = line.slice(clock[0].length);
    const turn = named(line);
    if (turn) {
      if (turns.length === 0 && HEADER_LABELS.has(turn.speaker.toLowerCase())) continue;
      turns.push({ speaker: turn.speaker, text: turn.words, ...(clock ? { start: clock[1] } : {}) });
    } else if (turns.length > 0) {
      // A line without a name carries on the turn before it. Anything before the first turn is a heading and is left out.
      const last = turns[turns.length - 1];
      last.text = join(last.text, line);
    }
  }
  return turns;
}

const ENTITIES: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&nbsp;": " ", "&quot;": '"' };

function cueTurns(rows: string[]): Turn[] {
  // Blocks are separated by empty lines. A block is a cue only when it holds a timing line: the header, NOTE and STYLE blocks do not.
  const blocks: string[][] = [[]];
  for (const row of rows) {
    if (row.trim()) blocks[blocks.length - 1].push(row.trim());
    else blocks.push([]);
  }
  const turns: Turn[] = [];
  for (const block of blocks) {
    const at = block.findIndex((line) => TIMING.test(line));
    if (at === -1 || block[0].startsWith("NOTE")) continue;
    const [, start, end] = TIMING.exec(block[at])!;
    let speaker: string | null = null;
    let words = "";
    for (const row of block.slice(at + 1)) {
      const voice = /<v(?:\.[^\s>]*)?\s+([^>]+)>/.exec(row);
      let line = row
        .replace(/<[^>]*>/g, "")
        .replace(/&(amp|lt|gt|nbsp|quot);/g, (entity) => ENTITIES[entity])
        .trim();
      if (voice) speaker = voice[1].trim();
      else if (!words) {
        const turn = named(line);
        if (turn) {
          speaker = turn.speaker;
          line = turn.words;
        }
      }
      words = join(words, line);
    }
    const last = turns[turns.length - 1];
    if (last && (speaker === null || speaker === last.speaker)) {
      last.text = join(last.text, words);
      last.end = end;
    } else if (speaker !== null) {
      turns.push({ speaker, text: words, start, end });
    }
  }
  return turns;
}

/** `customer`: the name of the speaker whose words count. Left out: the first speaker who is not the one who speaks first, with a warning. */
export function parseTranscript(input: string, options: { customer?: string } = {}): Transcript {
  const format = detectFormat(input);
  const rows = input.replace(/^\uFEFF/, "").split(/\r\n?|\n/);
  const turns = (format === "text" ? textTurns(rows) : cueTurns(rows)).filter((turn) => turn.text);
  const speakers = [...new Set(turns.map((turn) => turn.speaker))];
  const warnings: string[] = [];

  let customer: string | null;
  const wanted = options.customer?.trim();
  if (wanted) {
    customer = speakers.find((speaker) => speaker.toLowerCase() === wanted.toLowerCase()) ?? null;
    if (customer === null) throw new UnknownSpeakerError(wanted, speakers);
  } else {
    customer = speakers[1] ?? null;
    if (customer !== null) warnings.push(defaultCustomerWarning(customer));
  }

  const lines = turns.map((turn, i): Line => ({
    id: `L${i + 1}`,
    speaker: turn.speaker,
    role: turn.speaker === customer ? "customer" : "interviewer",
    text: turn.text,
    ...(turn.start ? { start: turn.start } : {}),
    ...(turn.end ? { end: turn.end } : {}),
  }));
  return { format, lines, speakers, customer, warnings };
}
