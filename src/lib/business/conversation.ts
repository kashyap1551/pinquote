import { countTurns, MAX_CHARACTERS, MIN_TURNS, sizeOf } from "../transcript/gate";
import { readTurns, type Format, type Line, type Turn } from "../transcript/parse";
import { objectsIn, deskTalks, type LeftOut, type Totals } from "../transcript/desk";
import { brokenTable, readTable } from "../transcript/table";
import { redactText } from "../transcript/redact";
import { MAX_LINES } from "../live/limits";
import { bare, customerOnly, fold, mayBeOurs, memberOf, type Member } from "./team";

// One file becomes one conversation (PQ-58): what is in it, and what the file and its name say about it. Everything read here can be corrected
// by the person before it is used. Code, not AI. In a line, the role "interviewer" is our side.

export type ConversationType = "sales" | "service";
export type SalesResult = "won" | "lost" | "open" | "";

export const MAX_FILES = 60;
/** Messages a chat or an email thread needs, at least one from each side. A call needs MIN_TURNS turns. */
export const MIN_MESSAGES = 3;

export type Draft = {
  file: string;
  format: Format;
  turns: Turn[];
  messages: number;
  /** The customer before the team took a part of the name, and after it. */
  called?: { from: string; to: string };
  /** A table that does not say which messages belong together. */
  several?: boolean;
  /** One side may be all there is: a review, or a message nobody answered, that the person chose to have read. */
  alone?: boolean;
  /** A ticket of a help desk (PQ-86): who of ours the file says answered first, and what of this ticket was not taken. */
  desk?: { agent: string; left: Omit<LeftOut, "noCustomer"> };
  /** What was attached to a saved email and is not read. */
  attached?: string[];
  /** In the order they first speak. */
  speakers: string[];
  type: ConversationType;
  /** The type is only guessed: it follows the place of our person until the person sets it. */
  guessed?: boolean;
  /** YYYY-MM-DD, or empty when neither the file nor its name says. */
  date: string;
  result: SalesResult;
  /** The customer company: one for each conversation, however many of its people speak. */
  customer: string;
  /** The speakers on our side. */
  ours: string[];
  /** The team member behind our first speaker, or empty when it is not known. Never shown in a report. */
  person: string;
  /** How our side was found. "first": by a first name only, to be checked. "none": the person must choose. "chosen": the person chose. */
  oursBy: "full" | "first" | "none" | "chosen";
  /** Speakers counted as customers who may be one of our people, or no person at all ("Basic: three dollars"): the person must check them. */
  check: string[];
};

export type Problem = "empty" | "not_text" | "too_long" | "no_speakers" | "one_speaker" | "no_side" | "no_customer" | "short_call" | "short_chat";

export type Conversation = {
  id: string;
  type: ConversationType;
  date: string;
  result: SalesResult;
  customer: string;
  person: string;
  /** The number of a help desk's ticket (PQ-87), so that its quotes can be found there. */
  ticket?: string;
  /** The file of a chat whose customer has no name (PQ-88), so that the owner can find the chat. Never sent. */
  file?: string;
  lines: Line[];
  /** The day of each line, for a chat or an email thread that goes over more than one (PQ-72). */
  days?: string[];
};

/** The day of a line, such as "L3": a chat of months says more than the day it began. */
export const dayOfLine = (conversation: Pick<Conversation, "date" | "days">, line: string): string => conversation.days?.[Number(line.slice(1)) - 1] || conversation.date;

const realDate = (y: number, m: number, d: number): string => {
  const date = new Date(Date.UTC(y, m - 1, d));
  return y >= 1990 && y < 2100 && date.getUTCMonth() === m - 1 && date.getUTCDate() === d ? date.toISOString().slice(0, 10) : "";
};

const ISO_DATE = /(?<!\d)(\d{4})([-._/])(\d{1,2})\2(\d{1,2})(?!\d)/;
const DAY_FIRST = /(?<!\d)(\d{1,2})\.(\d{1,2})\.(\d{4})(?!\d)/;

const SLASHED = /(?<!\d)(\d{1,2})([-./])(\d{1,2})\2(\d{4})(?!\d)/;

/** A date written year first or with dots. "03/04/2026" can mean two days, so it is not read; "03/14/2026" can mean one only. */
export function dateIn(text: string): string {
  const iso = ISO_DATE.exec(text);
  if (iso) return realDate(Number(iso[1]), Number(iso[3]), Number(iso[4]));
  const [, a, , b, year] = SLASHED.exec(text) ?? [];
  if (Number(b) > 12) return realDate(Number(year), Number(a), Number(b));
  if (Number(a) > 12) return realDate(Number(year), Number(b), Number(a));
  const dots = DAY_FIRST.exec(text);
  return dots ? realDate(Number(dots[3]), Number(dots[2]), Number(dots[1])) : "";
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

/** "Mon, 28 Sep 2026 10:21" and "September 28, 2026". shortcut: English months only; the person fills in the rest. */
export function dateInWords(text: string): string {
  // No month has more than 20 letters: without a limit one endless word is searched again from each of its letters.
  const [, day, month, year] = /(?<!\d)(\d{1,2})\.?\s+(\p{L}{3,20})\.?\s+(\d{4})/u.exec(text) ?? (/(?<!\p{L})(\p{L}{3,20})\.?\s+(\d{1,2}),?\s+(\d{4})/u.exec(text) ?? []).map((part, i, all) => all[[0, 2, 1, 3][i]]);
  const at = month ? MONTHS.indexOf(month.slice(0, 3).toLowerCase()) : -1;
  return at === -1 ? "" : realDate(Number(year), at + 1, Number(day));
}

// The days of a chat (PQ-67). "3/4/26" is 3 April or March 4: a number above 12 anywhere in the file decides, dots mean day first, and else the
// person is asked. Once the order is known each line's day is written year first, and stays so.

/** "year": 26-12-03, which nobody has to be asked about. */
export type Order = "day" | "month";
type Written = Order | "year";
const SHORT_DAY = /^(\d{1,2})([-./])(\d{1,2})\2(\d{4}|\d{2})(?!\d)/;

function orderIn(turns: readonly Pick<Turn, "start">[]): Written | null {
  const days = turns.map((turn) => SHORT_DAY.exec(turn.start ?? "")).filter((day) => day !== null);
  // The same high number in front all the time, and another behind it each day, or a year long past: the year stands in front.
  const [first] = days;
  if (first && days.every((d) => d[4].length === 2 && d[1] === first[1]) && Number(first[1]) >= 20 && (new Set(days.map((d) => d[4])).size > 1 || Number(first[4]) < 15)) return "year";
  const day = days.some((d) => Number(d[1]) > 12);
  const month = days.some((d) => Number(d[3]) > 12);
  if (day !== month) return day ? "day" : "month";
  return !day && days.length > 0 && days.every((d) => d[2] === "." || d[1] === d[3]) ? "day" : null;
}

const dayOf = (start: string, order: Written): string => {
  const [, a, , b, year] = SHORT_DAY.exec(start) ?? [];
  if (order === "year") return year ? realDate(Number(`20${a}`), Number(b), Number(year)) : "";
  return year ? realDate(Number(year.length === 2 ? `20${year}` : year), Number(order === "day" ? b : a), Number(order === "day" ? a : b)) : "";
};

const withDays = (turns: readonly Turn[], order: Written): Turn[] => turns.map((turn) => (turn.start && dayOf(turn.start, order) ? { ...turn, start: turn.start.replace(SHORT_DAY, dayOf(turn.start, order)) } : turn));

/** The first day of a chat that can mean two, as it is written and as both, when nothing says which: the person is asked. */
export function daysToAsk(draft: Pick<Draft, "date" | "turns">): (Record<Order, string> & { written: string }) | null {
  if (draft.date) return null;
  for (const { start = "" } of draft.turns) {
    const days = { written: SHORT_DAY.exec(start)?.[0] ?? "", day: dayOf(start, "day"), month: dayOf(start, "month") };
    if (days.day && days.month && days.day !== days.month) return days;
  }
  return null;
}

/** The person says which day it is. */
export function chooseDays(draft: Draft, order: Order): Draft {
  const turns = withDays(draft.turns, order);
  return { ...draft, turns, date: dateIn(turns[0].start ?? "") };
}

/** How many messages these turns are: an email has one turn for each of its paragraphs. */
export const messagesIn = (format: Format, turns: readonly Turn[]): number => (format === "email" ? turns.filter((turn, i) => i === 0 || turn.speaker !== turns[i - 1].speaker || turn.start !== turns[i - 1].start).length : turns.length);

/** The day of each turn, for a chat or an email thread that goes over more than one. */
function daysOf(draft: Pick<Draft, "format" | "turns">): string[] | null {
  if (draft.format !== "text" && draft.format !== "email") return null;
  const days = draft.turns.map(({ start = "" }) => dateIn(start) || (draft.format === "email" ? dateInWords(start) : ""));
  return new Set(days.filter(Boolean)).size > 1 ? days : null;
}

/** From when to when a chat goes, when that is more than one day. */
export function spanOf(draft: Pick<Draft, "format" | "turns">): { from: string; to: string } | null {
  const days = draft.format === "text" ? draft.turns.map((turn) => dateIn(turn.start ?? "")).filter(Boolean).sort() : [];
  return days.length > 1 && days[0] !== days[days.length - 1] ? { from: days[0], to: days[days.length - 1] } : null;
}

/** A chat is divided where nobody wrote for this many days. */
export const SILENCE_DAYS = 14;

/**
 * A chat of many months as the conversations it holds: a new one begins after a silence of 14 days. What cannot stand alone (fewer than 3
 * messages, or one side only) stays with what was before it. The page shows that it was divided and can put it together again.
 * `from`: what stands before this turn was put together already and stays so.
 */
export function splitChat(draft: Draft, from = 0): Draft[] {
  const days = draft.format === "text" ? draft.turns.map((turn) => Date.parse(dateIn(turn.start ?? ""))) : [];
  if (days.length === 0 || days.some(Number.isNaN)) return [draft];
  const parts: Turn[][] = [];
  draft.turns.forEach((turn, i) => {
    if (i === 0 || (i >= from && days[i] - days[i - 1] >= SILENCE_DAYS * 86_400_000)) parts.push([]);
    parts[parts.length - 1].push(turn);
  });
  const stands = (turns: readonly Turn[]) => {
    const speakers = new Set(turns.map((turn) => turn.speaker));
    const ours = draft.ours.filter((speaker) => speakers.has(speaker)).length;
    return turns.length >= MIN_MESSAGES && speakers.size > 1 && (draft.ours.length === 0 || (ours > 0 && ours < speakers.size));
  };
  const whole: Turn[][] = [];
  for (const part of parts) {
    const before = whole[whole.length - 1];
    if (before && (!stands(part) || !stands(before))) before.push(...part);
    else whole.push(part);
  }
  if (whole.length === 1) return [draft];
  return whole.map((turns) => {
    const speakers = draft.speakers.filter((speaker) => turns.some((turn) => turn.speaker === speaker));
    return { ...draft, turns, messages: turns.length, speakers, ours: draft.ours.filter((speaker) => speakers.includes(speaker)), check: draft.check.filter((speaker) => speakers.includes(speaker)), date: dateIn(turns[0].start!) };
  });
}

/** The parts of a divided chat as one conversation again. What the person corrected in the first part stays. */
export function joinChat(parts: readonly Draft[]): Draft {
  const all = <T,>(of: (draft: Draft) => readonly T[]) => [...new Set(parts.flatMap(of))];
  return { ...parts[0], turns: parts.flatMap((part) => part.turns), messages: parts.reduce((sum, part) => sum + part.messages, 0), speakers: all((part) => part.speakers), ours: all((part) => part.ours), check: all((part) => part.check) };
}

function dateOf(file: string, text: string, format: Format, turns: readonly Turn[]): string {
  // Zoom writes "GMT20260311-090214": the day in world time, which can be a day off far from it. The person can correct it.
  const [, y, m, d] = /(?<![A-Za-z])GMT(\d{4})(\d{2})(\d{2})-\d{6}/.exec(file) ?? [];
  const named = dateIn(file) || (y ? realDate(Number(y), Number(m), Number(d)) : "");
  if (named) return named;
  // An email's date, or the day in front of a chat's time, as written: no time zone can move it.
  const written = turns[0]?.start ? dateIn(turns[0].start) || (format === "email" ? dateInWords(turns[0].start) : "") : "";
  if (written) return written;
  const rows = text.split(/\r\n?|\n/).slice(0, 15);
  const labelled = rows.find((row) => /^\W*(date|datum)\s*:/i.test(row));
  if (labelled) return dateIn(labelled) || dateInWords(labelled);
  // What stands above the first turn is a heading: "Ana and Dana (2026-03-12 10:00) - Transcript".
  const said = turns[0] ? rows.findIndex((row) => row.includes(turns[0].speaker) && (row.includes(turns[0].text.slice(0, 20)) || /\d:\d\d/.test(row))) : -1;
  return format === "text" ? (rows.slice(0, Math.max(0, said)).map((row) => dateIn(row) || dateInWords(row)).find(Boolean) ?? "") : "";
}

// Some ZIP programs read the bytes of an accented file name as an old character set: "café" comes out as "caf├⌐".
const CP437 = "ÇüéâäàåçêëèïîìÄÅÉæÆôöòûùÿÖÜ¢£¥₧ƒáíóúñÑªº¿⌐¬½¼¡«»░▒▓│┤╡╢╖╕╣║╗╝╜╛┐└┴┬├─┼╞╟╚╔╩╦╠═╬╧╨╤╥╙╘╒╓╫╪┘┌█▄▌▐▀αßΓπΣσµτΦΘΩδ∞φε∩≡±≥≤⌠⌡÷≈°∙·√ⁿ²■ ";

/** A file name with that damage undone, or the name as it is. */
export function repairName(name: string): string {
  if (!/[\u2500-\u257f]/.test(name)) return name;
  const bytes = [...name].map((char) => (char < "\u0080" ? char.charCodeAt(0) : CP437.indexOf(char) + 128));
  if (bytes.some((byte) => byte === 127)) return name;
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(new Uint8Array(bytes));
  } catch {
    return name;
  }
}

const SERVICE_WORDS = /\b(customer service|service|support|ticket|helpdesk|help desk)\b/i;
const SALES_WORDS = /\b(sales call|sales|discovery|demo)\b/i;
/** What a program calls a file by itself says nothing about the customer. */
const NOT_A_CUSTOMER = /^(transcript|call|recording|meeting|zoom|teams|meet|google|whatsapp|gmail|outlook|messenger|sms|conversation|export|exported|messages|_|audio|video|chat|email|file|untitled|new|copy|text|document|notes?|closed|caption|gmt|\W|\d)+$/i;

function fromName(file: string): { type: ConversationType | null; result: SalesResult; customer: string } {
  let name = file.replace(/\.[a-z0-9]{1,5}$/i, "").replace(/_/g, " ");
  // WhatsApp's own name for a chat. Who it is with stands in its lines.
  if (/^\W*(\d{1,4}\s+)?(whatsapp[ -]?chat|(chat|conversación|discussion|conversation) (de |do |del )?whatsapp)\b/i.test(name)) return { type: null, result: "", customer: "" };
  // Google Meet's own words around a meeting's name, with its time and often the time zone.
  name = name.replace(/[\s\-–]*\bnotes by gemini$/i, "").replace(/\b20\d\d \d\d \d\d \d\d \d\d\b(?:\s+(?:GMT[+-]\d{1,2}(?::?\d\d)?|[A-Z]{2,5})(?=\s*(?:[-–]|$)))?/, " ").replace(/^\s*meeting started\b/i, "").replace(ISO_DATE, " ").replace(DAY_FIRST, " ").replace(/^\s*\d{1,4}\s*[-.)]?\s+/, " ").trim();
  const type = SERVICE_WORDS.test(name) ? "service" : SALES_WORDS.test(name) ? "sales" : null;
  const result = type === "service" ? "" : ((/\W(won|lost)$/i.exec(name)?.[1].toLowerCase() ?? "") as SalesResult);
  if (result) name = name.replace(/\W+(won|lost)$/i, "");
  name = name.replace(/^(?:(?:weekly|monthly|first|second|intro|discovery|sales|support|service|follow-?up|short|quick|video|phone|zoom|teams)\s+)*(?:call|meeting|chat|demo|check-in) with (?=\p{L})/iu, "").replace(/^ticket review\s+/i, "");
  // Only a type word at the start or the end is about the file: "Harbour Room Service" keeps its name when "sales" stands in front.
  name = name.replace(type === "service" ? SERVICE_WORDS : SALES_WORDS, " ").replace(/^[\s\-–,.]+|[\s\-–,.]+$/g, "").replace(/\s+/g, " ");
  // "Bramble and Oat 12 May" and "Hollin Candle Co intro": the day and the kind of call are no part of a name.
  name = name.replace(/(?<![\p{L}\p{N}])(\d{1,2} (jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\p{L}*|(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\p{L}* \d{1,2})$/iu, "").replace(/\s+(intro|follow-?up)$/i, "").trim();
  return { type, result, customer: NOT_A_CUSTOMER.test(name) || !/\p{L}{2}/u.test(name) ? "" : name };
}

/** What meeting programs and people put in brackets behind a name that is no company: a role, a device, how to speak of somebody. */
const PRONOUN = "(?:she|her|hers|he|him|his|they|them|theirs|ze|zir|xe|xem|sie|ihr|er|ihm|elle|il|ella|él|any|all pronouns)";
const NO_COMPANY = new RegExp(`^(?:guest|external|host|co-?host|customer|client|unverified|me|you|owner|founder|co-?founder|manager|director|ceo|cto|cfo|coo|iphone|ipad|android|mobile|phone|laptop|desktop|pc|mac|${PRONOUN}(?:\\s*[/,|]\\s*${PRONOUN})*|gm|vp|work|home|office|sales|support|service|.*\\b(?:iphone|ipad|galaxy|pixel)\\b.*|(?:she|he|they)\\s*/.*|.*\\b(?:manager|director|officer|assistant|owner))$`, "i");

/** A company in brackets after a customer's name, else the first customer's own name. */
function customerOf(speakers: readonly string[], ours: readonly string[]): string {
  const theirs = speakers.filter((speaker) => !ours.includes(speaker));
  const company = theirs.flatMap((speaker) => [...speaker.matchAll(/\(([^()]+)\)/g)].map(([, inside]) => inside.trim())).find((inside) => inside && !NO_COMPANY.test(inside));
  // "Speaker 2" is no customer: with it, every such conversation would count as one and the same.
  return company ?? (theirs[0] && !isLabel(bare(theirs[0])) ? bare(theirs[0]) : "");
}

/**
 * Chats have a day, "AM" or "PM", or hours and minutes: "[09:12]". A call has the time since it began, "[0:04]", or a time with seconds.
 * shortcut: "[06:10]" and later is taken for a time of day, so a recording cut to begin after its sixth minute may be short and still pass.
 */
const isTimeOfDay = (start: string): boolean => /[ap]\.?m/i.test(start) || /\d[-./]\d{1,2}[-./]\d/.test(start) || (/^\d{1,2}[:.]\d{2}$/.test(start) && Number.parseInt(start, 10) >= 6);

/** A chat or email thread may be short. shortcut: text without times is taken for a call, unless it is customer service; ask the person if real files show it matters. */
export function isShortForm(draft: Pick<Draft, "format" | "turns" | "type">): boolean {
  if (draft.format !== "text") return draft.format === "email";
  const start = draft.turns[0]?.start;
  return start ? isTimeOfDay(start) : draft.type === "service";
}

/** One or two turns beside two people who say much more: a third person, or words with a colon behind them. */
const isRare = (speaker: string, turns: readonly Turn[]): boolean => {
  const times = new Map<string, number>();
  for (const turn of turns) times.set(turn.speaker, (times.get(turn.speaker) ?? 0) + 1);
  return times.get(speaker)! <= 2 && [...times.values()].filter((n) => n >= 3).length >= 2;
};

/** Who of the speakers is on our side, by the team's names. */
function sideOf(speakers: readonly string[], turns: readonly Turn[], team: readonly Member[]): Pick<Draft, "ours" | "person" | "oursBy" | "check"> {
  const matches = speakers.map((speaker) => ({ speaker, match: memberOf(speaker, team) }));
  const full = matches.filter((m) => m.match?.by === "full");
  let found = full.length > 0 ? full : matches.filter((m) => m.match);
  // Everybody on our side means that a customer has the name of one of our people: the person says which is which.
  if (found.length === speakers.length) found = [];
  const ours = found.map((m) => m.speaker);
  return {
    ours,
    person: found[0]?.match?.member.name ?? "",
    oursBy: found.length === 0 ? "none" : full.length > 0 ? "full" : "first",
    check: ours.length === 0 ? [] : speakers.filter((speaker) => !ours.includes(speaker) && (mayBeOurs(speaker, team) || isRare(speaker, turns))),
  };
}

/** Customer service says more than how the file is written. Sales does not: a salesperson's chat need not be a sales call. */
const guessType = ({ format, turns, person }: Pick<Draft, "format" | "turns" | "person">, team: readonly Member[]): ConversationType =>
  team.find((member) => member.name === person)?.role === "service" || format === "email" || (format === "text" && turns[0]?.start && isTimeOfDay(turns[0].start)) ? "service" : "sales";

/** The kind of conversation again, after the team or our side changed. What the file's name says, or the person, stays. */
export const retype = (draft: Draft, team: readonly Member[]): Draft => (draft.guessed ? { ...draft, type: guessType(draft, team) } : draft);

/** The same file after the team in the description changed. */
export function rematch(draft: Draft, team: readonly Member[]): Draft {
  const side = sideOf(draft.speakers, draft.turns, team);
  // A name is saved at each letter: "Dana" on the way to "Dana Berg" takes nothing from "Dana Foods" for good.
  const from = draft.called && draft.called.to === draft.customer ? draft.called.from : draft.customer;
  const to = customerOnly(from, team) || (side.ours.length > 0 ? customerOf(draft.speakers, side.ours) : "");
  return { ...retype({ ...draft, ...side }, team), customer: to, called: to !== from ? { from, to } : undefined };
}

export function readDraft(fileName: string, text: string, team: readonly Member[]): Draft {
  const file = repairName(fileName).normalize("NFC");
  const { format, turns, messages } = readTurns(text);
  return draftOf(file, fromName(file), format, turns, messages, text, team);
}

const othersIn = (draft: Pick<Draft, "speakers" | "ours">): number => draft.speakers.filter((speaker) => !draft.ours.includes(speaker)).length;

/** Whether the messages of a table may be of several customers, and the person has not said that they are one conversation. */
export const maySeveral = (draft: Draft): boolean => draft.several === true && draft.ours.length > 0 && othersIn(draft) > 1;

/** Who answered, as the team's list writes the name, so that what is counted with one person counts with that one. */
export const deskPerson = (agent: string, team: readonly Member[]): string => memberOf(agent, team)?.member.name ?? agent;

/** A ticket whose file says who is who: nothing about the sides is guessed, and one answer or none is all there needs to be. */
const sidedBy = (draft: Draft, { ours, agent, customer }: { ours: string[]; agent: string; customer: string }, left: Omit<LeftOut, "noCustomer">, team: readonly Member[]): Draft => ({
  ...draft,
  alone: true,
  type: "service",
  guessed: false,
  result: "",
  ours,
  person: deskPerson(agent, team),
  oursBy: "chosen",
  check: [],
  customer,
  called: undefined,
  desk: { agent, left },
});

export const DESK_FILE = /\.(json|jsonl|ndjson)$/i;

/** A help desk's file or a table that was cut off or damaged (PQ-91): it says so, and nothing in it is read. */
export function isBroken(fileName: string, text: string): boolean {
  if (DESK_FILE.test(fileName)) return /^\uFEFF?\s*[[{]/.test(text) && !objectsIn(text);
  return /\.(csv|tsv)$/i.test(fileName) && brokenTable(text);
}

/** All conversations of a file: one, those a table or a help desk's file holds, or the parts of a chat that goes over months. Null: a table without the columns it needs, or a .json file that is not known. */
export function readAll(fileName: string, text: string, team: readonly Member[]): { drafts: Draft[]; totals?: Totals } | null {
  if (DESK_FILE.test(fileName)) {
    const desk = deskTalks(text);
    if (!desk) return null;
    const file = repairName(fileName).normalize("NFC");
    const drafts = desk.talks.map(({ name, turns, ours, agent, customer, left }) => {
      const read: Draft = { file: `${file}, ${name}`, format: "text", turns, messages: turns.length, speakers: [...new Set(turns.map((turn) => turn.speaker))], type: "service", date: dateIn(turns[0].start ?? ""), result: "", customer, ours, person: "", oursBy: "chosen", check: [] };
      return sidedBy(read, { ours, agent, customer }, left, team);
    });
    return { drafts, totals: desk.totals };
  }
  if (!/\.(csv|tsv)$/i.test(fileName)) return { drafts: splitChat(readDraft(fileName, text, team)) };
  const table = readTable(text);
  if (!table) return null;
  const { talks, totals } = table;
  const file = repairName(fileName).normalize("NFC");
  // One program wrote the whole table: a day above 12 in one conversation says how it is written in all.
  const order = orderIn(talks.flatMap((talk) => talk.turns));
  const drafts = talks.map(({ name, turns: read, unsure, review, desk }) => {
    const turns = read.map((turn) => ({ ...turn, start: dateIn(turn.start!) || SHORT_DAY.test(turn.start!) || !dateInWords(turn.start!) ? turn.start : `${dateInWords(turn.start!)} ${turn.start}` }));
    // Some programs save the newest message first.
    const [first, last] = [turns[0], turns[turns.length - 1]];
    const newestFirst = (order ? [order] : (["day", "month"] as const)).every((o) => momentOf(last.start!, o) < momentOf(first.start!, o));
    const draft = draftOf(name ? `${file}, ${name}` : file, { type: null, result: "", customer: "" }, "text", newestFirst ? turns.reverse() : turns, turns.length, "", team, order);
    if (review) {
      const theirs = draft.turns[0].speaker;
      const person = (review.reply && memberOf(review.reply, team)?.member.name) || "";
      return { ...draft, alone: true, type: "service" as const, guessed: false, ours: review.reply ? [review.reply] : [], person, oursBy: "chosen" as const, check: [], customer: bare(theirs), called: undefined };
    }
    if (desk?.ours) return sidedBy(draft, { ...desk, ours: desk.ours }, desk.left, team);
    const counted = desk ? { ...draft, desk: { agent: "", left: desk.left } } : draft;
    // Nothing says which messages belong together: with more than one customer in it, these may be several conversations.
    return (!name || unsure) && othersIn(counted) > 1 ? { ...counted, several: true } : counted;
  });
  return { drafts, ...(totals ? { totals } : {}) };
}

export const readDrafts = (fileName: string, text: string, team: readonly Member[]): Draft[] | null => readAll(fileName, text, team)?.drafts ?? null;

/** A day and a time as text that sorts: "2026-03-12 14:05:00". */
function momentOf(start: string, order: Written): string {
  const [, hour = "0", minute = "00", second = "00", half = ""] = /(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([ap])?/i.exec(start) ?? [];
  const h = half ? (Number(hour) % 12) + (half.toLowerCase() === "p" ? 12 : 0) : Number(hour);
  return `${dateIn(start) || dayOf(start, order)} ${String(h).padStart(2, "0")}:${minute}:${second}`;
}

function draftOf(file: string, name: ReturnType<typeof fromName>, format: Format, read: Turn[], messages: number, text: string, team: readonly Member[], known: Written | null = null): Draft {
  // A date in the file's name can say which of its two days a chat's first line means.
  const named = dateIn(file);
  const order = known ?? orderIn(read) ?? (["day", "month"] as const).find((o) => named && read[0]?.start && dayOf(read[0].start, o) === named) ?? null;
  const turns = order ? withDays(read, order) : read;
  const speakers = [...new Set(turns.map((turn) => turn.speaker))];
  const side = sideOf(speakers, turns, team);
  // A saved email is often called after its subject, which is no customer.
  const subject = format === "email" ? customerKey(/^subject:\s*(.*)$/im.exec(text)?.[1] ?? "") : "";
  const plain = (words: string) => words.replace(/^(?:(?:gmail|re|fwd?|aw|wg)\s+)+/, "");
  const called = plain(customerKey(file.replace(/\.[a-z0-9]{1,5}$/i, "").replace(/\W+(won|lost)$/i, "").replace(/\s*\(\d+\)$/, "")));
  // Programs cut a long subject short in the file's name.
  const customer = subject && (called === plain(subject) || (called.length >= 15 && plain(subject).startsWith(called))) ? "" : name.customer;
  // "won" or "lost" in the name is said of a sales call, whoever had it.
  const guessed = name.type === null && !name.result;
  const theirs = customerFrom(customerOnly(customer, team), speakers, side.ours, team, format === "email" || (format === "text" && !!turns[0]?.start && isTimeOfDay(turns[0].start)));
  const type = name.type ?? (name.result && format !== "email" ? "sales" : guessType({ format, turns, person: side.person }, team));
  return {
    file,
    format,
    turns,
    messages,
    speakers,
    type,
    guessed,
    date: dateOf(file, text, format, turns),
    result: type === "sales" ? name.result : "",
    customer: theirs,
    ...(customer && theirs !== customer ? { called: { from: customer, to: theirs } } : {}),
    ...side,
  };
}

/**
 * The customer's name, from the file's name or from who speaks. A file's name with a name of one of ours in it would bring that name into the
 * report, so it is not used. In an email or a chat with one customer, a file called after that person, after a subject or in a program's way
 * ("late-arrival-okonjo") gives way to the speaker's own name: else one person counts as two.
 */
function customerFrom(named: string, speakers: readonly string[], ours: readonly string[], team: readonly Member[], written: boolean): string {
  const spoken = ours.length > 0 ? customerOf(speakers, ours) : "";
  const file = named && mayBeOurs(named, team) ? "" : named;
  const others = speakers.filter((speaker) => !ours.includes(speaker));
  if (!file) return spoken;
  if (!written || !spoken || ours.length === 0 || others.length !== 1) return file;
  const words = customerKey(file).split(" ").filter((word) => word.length > 1);
  const who = customerKey(bare(others[0])).replace(/ /g, "");
  const same = words.length > 0 && words.every((word) => who.includes(word));
  // "late-arrival-okonjo", and a sentence such as "Damp in Flat 4": a company's name has no small words but these.
  const slug = /^[\p{Ll}\p{N}]+([-_][\p{Ll}\p{N}]+)+$/u.test(file);
  const sentence = file.split(/\s+/).some((word) => /^\p{Ll}/u.test(word) && !/^(and|of|the|de|du|da|del|la|le|und|y|et|von|van)$/.test(word));
  return same || slug || sentence ? spoken : file;
}

const LABEL_WORD = `(?:${["our", "side", "speaker", "sprecher", "participant", "agent", "host", "user", "person", "unknown", "sales", "sales(?:man|woman|person)", "service", "support", "representative", "rep", "manager", "we", "us", "me", "you", "team", "interviewer", "customer"].join("|")})`;
const LABEL = new RegExp(`^${LABEL_WORD}(?:[\\s#-]+(?:${LABEL_WORD}|\\d+|\\p{L}))*$`, "iu");

/** What stands for a person without naming one: "Speaker 1", "Customer service". "Support Maria" names one. */
export const isLabel = (speaker: string): boolean => LABEL.test(speaker.trim());

/** The name behind a label: "Support Maria" is Maria. */
export const nameIn = (speaker: string): string => (isLabel(speaker) ? "" : speaker.replace(new RegExp(`^(?:${LABEL_WORD}[\\s#-]+)+`, "iu"), "").trim());

/** The person says who is on our side, and, when it is known, which team member it is. */
export function chooseOurs(draft: Draft, ours: readonly string[], team: readonly Member[], person = ""): Draft {
  const chosen = draft.speakers.filter((speaker) => ours.includes(speaker));
  const known = chosen.map((speaker) => memberOf(speaker, team)?.member.name).find(Boolean);
  // A label such as "Speaker 1" is not a person: which of our people it is stays unknown until the person says so.
  const label = chosen.map(bare).find((speaker) => !isLabel(speaker));
  return retype({ ...draft, ours: chosen, person: person || known || label || "", customer: draft.customer || customerOf(draft.speakers, chosen), oursBy: chosen.length > 0 ? "chosen" : "none", check: [] }, team);
}

/** What stands in place of a line the person left out. Line numbers stay as they were. */
export const LEFT_OUT = "[left out]";

/** The numbered lines, without email addresses and phone numbers: nothing after this step sees one. */
export const linesOf = (draft: Pick<Draft, "turns" | "ours">): Line[] =>
  draft.turns.map((turn, i) => ({ id: `L${i + 1}`, speaker: redactText(turn.speaker).text, role: draft.ours.includes(turn.speaker) ? "interviewer" : "customer", text: turn.left ? LEFT_OUT : redactText(turn.text).text }));

/** Why this conversation cannot be used yet, or null. */
export function problemOf(draft: Draft): Problem | null {
  if (draft.speakers.length === 0) return "no_speakers";
  if (draft.speakers.length === 1 && !draft.alone) return "one_speaker";
  const lines = linesOf(draft);
  // The server counts a line with its side in place of the name: the longer of the two must fit.
  if (lines.length > MAX_LINES || Math.max(sizeOf(lines), sizeOf(lines.map((line) => ({ ...line, speaker: line.role })))) > MAX_CHARACTERS) return "too_long";
  if (draft.alone) return draft.ours.length === draft.speakers.length ? "no_customer" : null;
  if (draft.ours.length === 0) return "no_side";
  if (draft.ours.length === draft.speakers.length) return "no_customer";
  if (isShortForm(draft)) return draft.messages < MIN_MESSAGES ? "short_chat" : null;
  return countTurns({ format: draft.format, lines, speakers: draft.speakers, customer: null, warnings: [] }).length < MIN_TURNS ? "short_call" : null;
}

/** "tickets.csv, 5521" is number 5521. */
export const ticketOf = (file: string): string => /\.(?:[ct]sv|json|jsonl|ndjson), (.+)$/i.exec(file)?.[1] ?? "";

/** The last day anything was written in a conversation, or "". */
export const lastDayOf = (parts: readonly Pick<Draft, "turns">[]): string => parts.flatMap((part) => part.turns.map((turn) => dateIn(turn.start ?? ""))).sort().at(-1) ?? "";

const ticketIn = (file: string): string => /, (?=[^,]*\d)([\w#-]{1,20})$/.exec(file)?.[1] ?? "";

export const conversationOf = (draft: Draft, id: string): Conversation => ({
  id,
  type: draft.type,
  date: draft.date,
  result: draft.type === "sales" ? draft.result : "",
  // A caller shown by a number, or a sender by an address, keeps neither.
  customer: redactText(draft.customer).text,
  person: draft.person,
  // Only a number or a code: a file's name can hold somebody's name.
  ...(draft.desk && ticketIn(draft.file) ? { ticket: ticketIn(draft.file) } : {}),
  lines: linesOf(draft),
  ...(daysOf(draft) ? { days: daysOf(draft)! } : {}),
});

/** One customer company, however it is written: "Smoke & Barrel" and "Smoke and Barrel" are one, "Whitlock's" and "Whitlocks" too. */
export const customerKey = (name: string): string => fold(name).replace(/&/g, " and ").replace(/['.]/g, "").replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim();

/** The text of a file, or why it is not text. Files are UTF-8, or UTF-16 with its mark; older ones are read as Windows Latin. */
export function decodeText(bytes: Uint8Array): { text: string } | "empty" | "not_text" {
  if (bytes.length === 0) return "empty";
  const utf16 = bytes[0] === 0xff && bytes[1] === 0xfe ? "utf-16le" : bytes[0] === 0xfe && bytes[1] === 0xff ? "utf-16be" : null;
  if (!utf16 && bytes.subarray(0, 4_096).includes(0)) return "not_text";
  let text: string;
  try {
    text = new TextDecoder(utf16 ?? "utf-8", { fatal: true }).decode(bytes);
  } catch {
    text = new TextDecoder("windows-1252").decode(bytes);
  }
  // A photo or a document has control characters that no text has.
  const odd = text.slice(0, 4_096).replace(/[^\u0001-\u0008\u000e-\u001a\u001c-\u001f\ufffd]/g, "").length;
  if (odd > 4) return "not_text";
  return text.trim() ? { text } : "empty";
}
