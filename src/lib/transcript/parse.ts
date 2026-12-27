import { chatTurns, isProgramRow } from "./chat";

// Reads a conversation into numbered lines (L1, L2, ...). Code, not AI. Plain text, WebVTT, SRT and email threads.
// Plain text comes in two layouts (PQ-58): the name on the line of its words ("Name: words", with or without a time, in bold, with a company in
// brackets), or on a line of its own with a time ("Name   0:12", "0:12 | Name") and the words below. One layout is chosen for the whole file, so
// that a colon or a time inside a sentence is not taken for a name.
// In plain text each named line is one numbered line. In WebVTT and SRT the cues of one speaker, one after another, are joined into one line.
// In an email thread each paragraph is one numbered line.

export type Role = "interviewer" | "customer";

export type Line = { id: string; speaker: string; role: Role; text: string; start?: string; end?: string };

export type Format = "text" | "vtt" | "srt" | "email";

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

export type Turn = { speaker: string; text: string; start?: string; end?: string; /** The person left this line out: its words are not sent and not shown. */ left?: boolean };

const TIME = /\d{1,2}[:.]\d{2}(?:[:.]\d{2})?(?:[.,]\d{1,3})?(?:\s?[AaPp]\.?[Mm]\.?)?/.source;
const DAY = /(?:\d{1,4}[-./]\d{1,2}[-./]\d{1,4},?\s+)?/.source;
// A name: starts with a letter, is short, and holds none of the marks of a sentence. A company in brackets may follow it, with a comma in it.
// A comma may stand in it ("Dana Whitlock, GM") when it comes up again, and a caller may be a phone number.
const NAME = String.raw`(?:\p{L}[^:?!;"“”<>()|]{0,39}|\+?\d[\d ()-]{6,18}\d)(?:\((?!${TIME}\))[^()]{1,80}\))?`;
const NAMED = new RegExp(`^(${NAME})\\s*(?:[[(](${TIME})[\\])]\\s*)?:(?:\\s+|$)(.*)$`, "u");
const MAX_NAME_WORDS = 5;
/** A time in front of a name: "[0:12] ", "00:00:12 ", "[28.09.2026, 09:12] ", "9:12 AM - ". */
const CLOCK = new RegExp(`^[[(]?(${DAY}${TIME})[\\])]?\\s+(?:[-–|]\\s+)?`);
/** A line that holds only a name and a time, in either order. */
const NAME_TIME = new RegExp(`^(${NAME})\\s+[[(]?(${TIME})[\\])]?$`, "u");
const TIME_NAME = new RegExp(`^[[(]?(${TIME})[\\])]?\\s*[|–-]\\s*(${NAME})$`, "u");
// Marks that set the direction of a text and show nothing. Some chat programs put one in front of a line.
const DIRECTION = /[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g;
const HEADER_LABELS = new Set(["date", "time", "title", "meeting", "attendees", "participants", "duration", "subject", "recording", "transcript", "location"]);
// Words that open a sentence with a colon. Seen once in front of a colon, each is part of the sentence and not a person.
const NOT_NAMES = new Set(
  "note notes ps p.s. update edit question answer example reminder warning important total price cost hint summary todo action agenda topic link address phone tel email so well look listen honestly okay ok yes no right anyway but and because also first second third then now meaning result problem issue deal basically".split(" "),
);
const TIMING = /^(\d{1,2}:\d{2}(?::\d{2})?[.,]\d{1,3})\s*-->\s*(\d{1,2}:\d{2}(?::\d{2})?[.,]\d{1,3})/;

type Named = { speaker: string; words: string; start?: string };

function named(text: string): Named | null {
  const m = NAMED.exec(text);
  if (!m || !shortName(m[1])) return null;
  return { speaker: m[1].trim(), words: m[3].trim(), ...(m[2] ? { start: m[2] } : {}) };
}

const shortName = (name: string) => name.replace(/\(.*\)/, "").trim().split(/\s+/).length <= MAX_NAME_WORDS;

const keyOf = (name: string) => name.toLowerCase().replace(/\s+/g, " ").trim();

const PARTICLES = new Set("de da di del della der den van von la le el al bin ibn du dos das y e of and the".split(" "));

const ROLE = /\b(agent|service|support|customer|manager|caller|owner|sales)\b/i;

type Label = { speaker: string; start?: string };

const DAYS = /^(mon|tues|wednes|thurs|fri|satur|sun)day$|^(montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|today|tomorrow|yesterday)$/i;

/**
 * Which labels of a file are people. One that comes up once and reads like the start of a sentence ("One more thing:") is not, nor is a day.
 * In doubt a label is a person: words may be shown under a wrong name, which the page asks about (conversation.ts, `check`), but never be put
 * into someone else's mouth.
 */
function people(labels: readonly Label[]): (label: Label) => boolean {
  const count = new Map<string, number>();
  for (const { speaker } of labels) count.set(keyOf(speaker), (count.get(keyOf(speaker)) ?? 0) + 1);
  const wordsOf = (speaker: string) => speaker.replace(/\(.*\)/, "").trim().split(/\s+/);
  return ({ speaker }) => {
    const words = wordsOf(speaker);
    const times = count.get(keyOf(speaker))!;
    if (DAYS.test(speaker)) return false;
    if (times >= 3) return true;
    if (speaker.replace(/\(.*\)/, "").includes(",")) return times >= 2 || ROLE.test(speaker);
    if (words.length === 1) return times >= 2 || !NOT_NAMES.has(keyOf(speaker));
    // Two names in it, as in "Aisha from Rotaplum", are enough.
    return words.filter((word) => /^\p{Lu}/u.test(word)).length >= 2 || words.every((word) => !/^\p{Ll}/u.test(word) || PARTICLES.has(word)) || ROLE.test(speaker) || (times >= 2 && words.length === 2);
  };
}

const join = (a: string, b: string) => (a && b ? `${a} ${b}` : a || b);

const clean = (input: string) => input.replace(/^\uFEFF/, "").replace(DIRECTION, "");
const rowsOf = (input: string) => clean(input).split(/\r\n?|\n/);

const EMAIL_FROM = /^\**(?:From|Von|De)\s*:\**\s*(.+)$/i;
const EMAIL_HEADER = /^\**(From|To|Cc|Bcc|Date|Sent|Subject|Reply-To|Von|An|Datum|Gesendet|Betreff|De|À|Envoyé|Objet)\s*:\**\s*(.*)$/iu;
const EMAIL_SUBJECT = /^\**(?:To|Subject|An|Betreff|À|Objet)\s*:/iu;

const SEPARATOR = /^([-_=*]\s?){4,}|^-+\s*Original Message/i;

/** An email begins at a "From:" line with a "To:" or "Subject:" line close below it. */
const startsEmail = (rows: readonly string[], i: number): boolean => EMAIL_FROM.test(rows[i].trim()) && rows.slice(i + 1, i + 6).some((row) => EMAIL_SUBJECT.test(row.trim()));

export function detectFormat(input: string): Format {
  const rows = rowsOf(input);
  if (rows.find((row) => row.trim())?.trim().startsWith("WEBVTT")) return "vtt";
  if (rows.some((row) => TIMING.test(row.trim()))) return "srt";
  // A call may hold one "From:" line. A thread opens with its headers, or has several.
  const emails = rows.filter((_, i) => startsEmail(rows, i)).length;
  const first = rows.find((row) => row.trim() && !SEPARATOR.test(row.trim()))?.trim() ?? "";
  return emails >= 2 || (emails === 1 && EMAIL_HEADER.test(first)) ? "email" : "text";
}

/** "Noor Haddad <noor@example.org>" is Noor Haddad. An address alone stays as it is. */
const sender = (from: string): string => from.replace(/\s*[<[(][^<>[\]()]*@[^<>[\]()]*[>\])]\s*$/, "").replace(/^["']|["']$/g, "").trim() || from.replace(/[<>]/g, "").trim();

/** One turn for each paragraph, and how many emails there are. What an email repeats of an earlier one ("> ...") is left out. */
function emailTurns(rows: string[]): { turns: Turn[]; messages: number } {
  const turns: Turn[] = [];
  let messages = 0;
  let speaker = "";
  let start: string | undefined;
  let head = false;
  let fresh = true;
  for (const [i, raw] of rows.entries()) {
    const row = raw.trim();
    if (startsEmail(rows, i)) {
      speaker = sender(EMAIL_FROM.exec(row)![1]);
      start = undefined;
      messages++;
      head = true;
      continue;
    }
    if (!messages) continue;
    const field = head ? EMAIL_HEADER.exec(row) : null;
    if (field) {
      if (/^(date|sent|datum|gesendet|envoyé)$/i.test(field[1])) start = field[2];
      continue;
    }
    if (!row) {
      fresh = true;
      continue;
    }
    head = false;
    if (SEPARATOR.test(row)) {
      fresh = true;
      continue;
    }
    if (row.startsWith(">") || /^(On|Am|Le)\b.*\b(wrote|schrieb|a écrit)\b.*:$/i.test(row)) continue;
    const last = turns[turns.length - 1];
    if (fresh || !last) turns.push({ speaker, text: row, ...(start ? { start } : {}) });
    else last.text = join(last.text, row);
    fresh = false;
  }
  return { turns, messages };
}

/** Zoom's saved chat: "10:02:11 From Dana Whitlock to Everyone: words". */
const unzoom = (row: string) => row.replace(new RegExp(`^(${TIME})\\s+From\\s+(.{1,60}?)\\s+to\\s+.{1,60}?:\\s*`, "i"), "$1 $2: ");

/** Zoom's saved captions: "[Dana Whitlock] 10:02:11", with the words below. */
const uncaption = (row: string) => row.replace(new RegExp(`^\\[([^\\[\\]]{1,40})\\]\\s+(${TIME})$`), "$1 $2");

/** "**Name:** words" and "**Name**: words" without the stars. */
const unbold = (row: string) => row.replace(/^(\*\*|__)(.+?)(:?)\1(:?)/, (_, _mark, inner: string, a: string, b: string) => `${inner}${a || b}`);

/** A time on a line of its own, as meeting programs put between the turns: with seconds, or several times in the file. Nobody said it. */
function loneTimes(rows: readonly string[]): (row: string) => boolean {
  const short = /^[[(]?\d{1,3}:\d{2}[\])]?$/;
  const many = rows.filter((row) => short.test(row.trim())).length >= 3;
  return (row) => /^[[(]?\d{1,2}:\d{2}:\d{2}[\])]?(\s*-->\s*\d{1,2}:\d{2}:\d{2})?$/.test(row) || (many && short.test(row));
}

function textTurns(rows: string[]): Turn[] {
  const chat = chatTurns(rows);
  if (chat) return chat;
  const isTime = loneTimes(rows);
  const read = rows
    .map((row) => uncaption(unzoom(unbold(row.trim()))))
    .filter((row) => row && !isTime(row) && !isProgramRow(row))
    .map((row) => {
      const before = NAME_TIME.exec(row);
      const after = before ? null : TIME_NAME.exec(row);
      const head = before ? { speaker: before[1].trim(), start: before[2] } : after ? { speaker: after[2].trim(), start: after[1] } : null;
      const clock = CLOCK.exec(row);
      const words = clock ? row.slice(clock[0].length) : row;
      const turn = named(unbold(words));
      return { row: words, whole: row, head: head && shortName(head.speaker) ? head : null, turn: turn && clock ? { ...turn, start: clock[1] } : turn };
    });
  const isHead = people(read.flatMap((r) => (r.head ? [r.head] : [])));
  const isTurn = people(read.flatMap((r) => (r.turn ? [r.turn] : [])));
  const heads = read.filter((r) => r.head && isHead(r.head)).length;
  // Names on lines of their own: more of them than names in front of words.
  const own = heads >= 2 && heads > read.filter((r) => r.turn && isTurn(r.turn)).length;

  const turns: Turn[] = [];
  for (const { row, whole, head, turn } of read) {
    if (own) {
      if (head && isHead(head)) turns.push({ speaker: head.speaker, text: "", start: head.start });
      else if (turns.length > 0) turns[turns.length - 1].text = join(turns[turns.length - 1].text, whole);
      continue;
    }
    if (turn && isTurn(turn)) {
      if (turns.length === 0 && HEADER_LABELS.has(turn.speaker.toLowerCase())) continue;
      turns.push({ speaker: turn.speaker, text: turn.words, ...(turn.start ? { start: turn.start } : {}) });
    } else if (turns.length > 0) {
      // A line without a name carries on the turn before it. Anything before the first turn is a heading and is left out.
      const last = turns[turns.length - 1];
      last.text = join(last.text, row);
    }
  }
  return turns;
}

const ENTITIES: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&nbsp;": " ", "&quot;": '"' };

type Cue = { start: string; end: string; rows: string[] };

/** A cue begins at its timing line and ends at an empty line or at the next cue. The header, NOTE and STYLE blocks have no timing and are left out. */
function cuesOf(rows: string[]): Cue[] {
  const cues: Cue[] = [];
  let open: Cue | null = null;
  for (const raw of rows) {
    const row = raw.trim();
    const timing = TIMING.exec(row);
    if (timing) {
      // Without an empty line between cues, the number of this cue was read as the last words of the one before.
      if (open && open.rows.length > 1 && /^\d+$/.test(open.rows[open.rows.length - 1])) open.rows.pop();
      open = { start: timing[1], end: timing[2], rows: [] };
      cues.push(open);
    } else if (!row) open = null;
    else open?.rows.push(row);
  }
  return cues;
}

function cueTurns(rows: string[]): Turn[] {
  const cues = cuesOf(rows).flatMap((cue) =>
    // One cue may hold two people's voices, each with its tag or with its name in front of a row.
    cue.rows
      .reduce<string[]>((parts, row) => (parts.length > 0 && !named(row.replace(/<[^>]*>/g, "")) ? [...parts.slice(0, -1), `${parts[parts.length - 1]} ${row}`] : [...parts, row]), [])
      .flatMap((part) => part.split(/(?=<v[.\s])/))
      .filter((piece) => piece.trim())
      .map((piece) => {
        const voice = /<v(?:\.[^\s>]*)?\s+([^>]+)>/.exec(piece)?.[1].trim();
        const text = piece
          .replace(/<[^>]*>/g, "")
          .replace(/&(amp|lt|gt|nbsp|quot);/g, (entity) => ENTITIES[entity])
          .trim();
        return { ...cue, voice, text, turn: voice ? null : named(text) };
      }),
  );
  const isTurn = people(cues.flatMap((cue) => (cue.turn ? [cue.turn] : [])));
  const turns: Turn[] = [];
  for (const { start, end, voice, text, turn } of cues) {
    const own = turn && isTurn(turn) ? turn : null;
    const speaker = voice ?? own?.speaker ?? null;
    const words = own ? own.words : text;
    const last = turns[turns.length - 1];
    if (last && (speaker === null || keyOf(speaker) === keyOf(last.speaker))) {
      last.text = join(last.text, words);
      last.end = end;
    } else if (speaker !== null) {
      turns.push({ speaker, text: words, start, end });
    }
  }
  return turns;
}

/** The turns of a file, each speaker under one spelling, and how many messages it holds: emails in a thread, else turns as written. */
export function readTurns(input: string): { format: Format; turns: Turn[]; messages: number } {
  const format = detectFormat(input);
  const rows = rowsOf(input);
  const mail = format === "email" ? emailTurns(rows) : null;
  const turns = (mail ? mail.turns : format === "text" ? textTurns(rows) : cueTurns(rows)).filter((turn) => turn.text);
  // "DANA" and "Dana" are one person, under the spelling that came first.
  const spelling = new Map<string, string>();
  for (const { speaker } of turns) if (!spelling.has(keyOf(speaker))) spelling.set(keyOf(speaker), speaker);
  return { format, turns: turns.map((turn) => ({ ...turn, speaker: spelling.get(keyOf(turn.speaker))! })), messages: mail ? mail.messages : turns.length };
}

/** `customer`: the name of the speaker whose words count. Left out: the first speaker who is not the one who speaks first, with a warning. */
export function parseTranscript(input: string, options: { customer?: string } = {}): Transcript {
  const { format, turns } = readTurns(input);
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
