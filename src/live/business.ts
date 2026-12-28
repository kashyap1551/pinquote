import type { Line } from "../lib/transcript/parse";
import { z } from "zod";
import { checkGroups, checkMoments, momentsSchema, speakerOf, standing } from "../lib/business/analyse";
import { chooseOurs, conversationOf, dateIn, daysToAsk, lastDayOf, ticketOf, customerKey, deskPerson, linesOf, maySeveral, messagesIn, nameIn, problemOf, rematch, retype, isShortForm, MAX_FILES, type Conversation, type Draft } from "../lib/business/conversation";
import { GROUP_PATH, READ_PATH } from "../lib/business/limits";
import { REPORT, WORK } from "../app/wording";
import { buildReport, peopleOf, type Problem, type Report } from "../lib/business/report";
import { EMAIL_REMOVED, fileShown, PHONE_REMOVED, redactText } from "../lib/transcript/redact";
import { bare, customerOnly, fold, hideTeam, moveTeam, teamOf, typedName, withoutTeam, memberOf, type Member } from "../lib/business/team";
import { findQuote } from "../lib/evidence/verify";
import { FIXES, MOMENT_KINDS, SIDE, type Group, type Moment } from "../lib/business/types";
import { CODE_HEADER } from "../lib/live/limits";

// The business report in the browser (PQ-60). Pure code: what the person has added, what is sent, and what the page shows of the answers.

/** A file as the page holds it. `bad`: why nothing could be read from it at all. */
export type Entry = { key: string; file: string; draft: Draft | null; bad: "empty" | "not_text" | "too_big" | "unreadable" | "twice" | "table" | "zip" | "mail" | "sent" | "desk" | "desk_empty" | "broken" | "big_export" | "copy" | null; /** The person has checked who is on our side. */ checked: boolean; /** The parts of one chat that was divided share this (PQ-67). */ chat?: string; /** Read before the page asked for an unclear day: it stays without a date. */ undated?: boolean; /** It may be this one, which is in the list already: the person is asked (PQ-72). */ same?: string; /** Each time a newer file made it longer. `at`: how many turns stood there before, 0 when all of it is new, null when the new ones stand between the old. `apart`: what stood there had been read, so only the rest is sent. */ grown?: { id: number; at: number | null; added: number; apart: boolean }[] };

export type Read = { moments: Moment[]; dropped: number };

/** Everything the person has done so far, kept in this browser. */
export type Work = { /** Conversations that did not fit in the list, and rows removed because they could not be used: the report says so. */ leftOut?: number; unused?: number; /** The tickets of a help desk that did not fit, not counted in `leftOut`: number and last day (PQ-90). Each once, however often its file is added. */ left?: Record<string, string>; description: string; /** The team, as the person lists it: a name may still be empty. */ people: Member[]; entries: Entry[]; read: Record<string, Read>; failed: string[]; groups: Group[] | null; /** What was read or grouped before a change, with what it was made from. When that is there again, as after a name is typed to its end or a change is undone, it counts again: it was paid for. */ kept?: Kept };

type Kept = { read: Record<string, { of: string; read: Read }>; groups: { groups: Group[]; /** What each conversation in it was. */ of: Record<string, string>; /** Those that waited then: the report was made without them. */ without: string[] } | null };

export const NO_WORK: Work = { description: "", people: [], entries: [], read: {}, failed: [], groups: null };

/** What an entry still needs before it can be read, or null. */
export type Needs = "same" | "several" | Exclude<Entry["bad"], null> | Exclude<ReturnType<typeof problemOf>, null> | "customer" | "check" | "date";

export function needsOf(entry: Entry): Needs | null {
  if (entry.bad) return entry.bad;
  if (entry.same) return "same";
  const draft = entry.draft!;
  const problem = piecesOf(entry).map((piece) => problemOf(piece.draft!)).find(Boolean) ?? null;
  const day = !entry.undated && daysToAsk(draft) !== null;
  // A chat of years can be divided once its days are known.
  if (problem) return problem === "too_long" && day ? "date" : problem;
  if (maySeveral(draft)) return "several";
  if (!entry.checked && (draft.oursBy === "first" || draft.check.length > 0)) return "check";
  if (day) return "date";
  return customerKey(draft.customer) ? null : "customer";
}

export const isUsable = (entry: Entry): boolean => needsOf(entry) === null;

/** What is sent in one request: a whole conversation, or what a newer file added to one that was read (PQ-72). `skip`: that many lines in front are there for the sense only and were read before. `shift`: how many lines of the conversation stand before the first one here. */
export type Piece = Pick<Entry, "key" | "draft"> & { of?: string; skip?: number; shift?: number };

/** So many messages before the new ones are sent with them: an answer is hard to judge without its question. */
const BEFORE = 6;

export function piecesOf(entry: Entry): Piece[] {
  const known = pieces.get(entry);
  if (known) return known;
  const made = cutUp(entry);
  pieces.set(entry, made);
  return made;
}

/** Worked out once: an entry is never changed in place. */
const pieces = new WeakMap<Entry, Piece[]>();

function cutUp(entry: Entry): Piece[] {
  const cuts = (entry.grown ?? []).flatMap(({ at, apart }) => (at && apart ? [at] : []));
  if (!entry.draft || cuts.length === 0) return [entry];
  const { draft } = entry;
  const some = (from: number, to: number): Draft => {
    const turns = draft.turns.slice(from, to);
    const speaks = new Set(turns.map((turn) => turn.speaker));
    return { ...draft, turns, messages: messagesIn(draft.format, turns), speakers: draft.speakers.filter((name) => speaks.has(name)), ours: draft.ours.filter((name) => speaks.has(name)) };
  };
  return [0, ...cuts].map((from, i) => {
    const to = cuts[i] ?? draft.turns.length;
    if (i === 0) return { key: entry.key, draft: some(0, to) };
    // Both sides must stand in it, and enough messages: it goes back as far as that takes.
    const enough = (at: number) => [null, "too_long"].includes(problemOf(some(at, to)));
    let start = Math.max(0, from - BEFORE);
    if (start > 0 && !enough(start)) {
      // More messages never make it worse: the last place that is enough is found by halving.
      let [low, high] = [0, start];
      while (high - low > 1) {
        const middle = (low + high) >> 1;
        if (enough(middle)) low = middle;
        else high = middle;
      }
      start = low;
    }
    return { key: `${entry.key}-${i}`, of: entry.key, draft: some(start, to), skip: from - start, shift: start };
  });
}

export const isRead = (work: Work, entry: Entry): boolean => piecesOf(entry).some((piece) => work.read[piece.key]);

/** A number for the words of a conversation, worked out once: its turns are never changed in place. */
const wordsNumber = new WeakMap<Draft["turns"], string>();
function numberOf(turns: Draft["turns"]): string {
  const known = wordsNumber.get(turns);
  if (known) return known;
  const made = hashOf(JSON.stringify(turns.map(({ speaker, text }) => [speaker, text])));
  wordsNumber.set(turns, made);
  return made;
}

/** All that the AI is given of an entry, as one short text. Empty when it cannot be read. A corrected name or date changes only what code counts. */
const madeFrom = (business: string, { draft }: Piece, usable: boolean): string => (draft && usable ? [hashOf(business), numberOf(draft.turns), hashOf(JSON.stringify([draft.type, draft.result, draft.ours]))].join("-") : "");

const madeOf = (business: string, entries: readonly Entry[]) => new Map(entries.flatMap((entry) => piecesOf(entry).map((piece) => [piece.key, madeFrom(business, piece, isUsable(entry))] as const)));

/** The work after a change: what was made from the same words still counts, or counts again. The rest is read again. */
function after(work: Work, next: Work): Work {
  const [business, now] = [businessFor(work), businessFor(next)];
  const before = madeOf(business, work.entries);
  const of = madeOf(now, next.entries);
  const kept: Kept = {
    // What was taken out of the list is gone.
    read: Object.fromEntries(Object.entries({ ...work.kept?.read, ...Object.fromEntries(Object.entries(work.read).map(([key, read]) => [key, { of: before.get(key)!, read }])) }).filter(([key]) => of.has(key))),
    groups: work.groups ? { groups: work.groups, of: Object.fromEntries(Object.keys(work.read).map((key) => [key, before.get(key)!])), without: waitingOf(work).map((entry) => entry.key) } : (work.kept?.groups ?? null),
  };
  const read = Object.fromEntries(Object.entries(kept.read).flatMap(([key, was]) => (was.of && was.of === of.get(key) ? [[key, was.read] as const] : [])));
  // A conversation taken out takes its moments with it; the problems of the others stand.
  const made = kept.groups;
  const stands = made !== null && Object.entries(made.of).every(([key, was]) => !of.has(key) || (read[key] !== undefined && of.get(key) === was)) && next.entries.filter(isUsable).flatMap(piecesOf).every(({ key }) => key in made.of || made.without.includes(key));
  return { ...next, read, failed: work.failed.filter((key) => of.has(key) && of.get(key) === before.get(key)), groups: stands ? made.groups : null, kept };
}

/** The description, or the team, as it is now. With another team every file whose side the person did not choose is matched again. */
export function withBusiness(work: Work, changed: Partial<Pick<Work, "description" | "people">>): Work {
  const next = { ...work, ...changed };
  const team = teamIn(next);
  const names = (of: readonly Member[]) => JSON.stringify(of.map((member) => member.name));
  const same = names(team) === names(teamIn(work));
  // The kind of a conversation follows the team, but one that was read stays as it was read.
  const placed = (entry: Entry, draft: Draft): Draft => (work.read[entry.key] || work.kept?.read[entry.key] ? { ...draft, type: entry.draft!.type } : retype(draft, team));
  // A help desk's file names who answered (PQ-86): written as the team's list writes it, unless the person chose somebody else.
  const answered = (draft: Draft): Draft => (draft.desk && draft.person === deskPerson(draft.desk.agent, teamIn(work)) ? { ...draft, person: deskPerson(draft.desk.agent, team) } : draft);
  const entries = work.entries.map((entry) => (!entry.draft ? entry : same || entry.draft.oursBy === "chosen" ? { ...entry, draft: placed(entry, answered(entry.draft)) } : { ...entry, checked: false, draft: placed(entry, rematch(entry.draft, team)) }));
  return after(work, { ...next, entries });
}

/**
 * The work after files were given their places (PQ-90). A ticket that did not fit is remembered by its number, so that the same file added
 * again counts it once; what is in the list now is not left. `leftOut`: all that did not fit, the tickets among it.
 */
export function withLeft(before: Work, next: Work, { leftOut, gone }: { leftOut: number; gone: readonly (readonly [string, string])[] }): Work {
  const listed = new Set(next.entries.flatMap((entry) => (entry.draft?.desk ? [ticketOf(entry.file)] : [])));
  // With no ticket in the list before, what was left of an export that was taken out says nothing.
  const was = before.entries.some((entry) => entry.draft?.desk) ? before.left : undefined;
  const left = Object.fromEntries(Object.entries({ ...was, ...Object.fromEntries(gone) }).filter(([ticket]) => !listed.has(ticket)));
  const others = leftOut - gone.length;
  return { ...next, left: Object.keys(left).length > 0 ? left : undefined, ...(others > 0 ? { leftOut: (before.leftOut ?? 0) + others } : {}) };
}

/** The work with its files changed. */
export const withEntries = (work: Work, change: (entries: Entry[]) => Entry[]): Work => after(work, { ...work, entries: change(work.entries) });

const lastDay = (entry: Entry): string => lastDayOf([entry.draft!]);

/**
 * The tickets that did not fit and are newer than one in a full list, each for the oldest one it is newer than (PQ-92). `gone` would leave
 * the list, `come` would take its places. A ticket without a day is not called older, and one that could not be read does not come.
 */
export function newerOf(entries: readonly Entry[], spare: readonly Entry[]): { gone: Entry[]; come: Entry[] } | null {
  if (entries.length < MAX_FILES) return null;
  const tickets = entries.filter((entry) => entry.draft?.desk);
  const listed = new Set(tickets.map((entry) => ticketOf(entry.file)));
  // Of one added twice, the later file's ticket counts.
  const waiting = [...new Map(spare.filter((entry) => isUsable(entry) && !listed.has(ticketOf(entry.file))).map((entry) => [ticketOf(entry.file), entry])).values()].sort((a, b) => lastDay(b).localeCompare(lastDay(a)));
  const oldest = tickets.filter((entry) => !entry.same && lastDay(entry)).sort((a, b) => lastDay(a).localeCompare(lastDay(b)));
  let n = 0;
  while (n < Math.min(oldest.length, waiting.length) && lastDay(waiting[n]) > lastDay(oldest[n])) n++;
  if (n === 0) return null;
  const next = Math.max(0, ...entries.map((entry) => Number(entry.key.slice(1)))) + 1;
  return { gone: oldest.slice(0, n), come: waiting.slice(0, n).map((entry, i) => ({ ...entry, key: `c${next + i}` })) };
}

/** The list with one set of tickets in the places of another. */
export function swapTickets(work: Work, gone: readonly Entry[], come: readonly Entry[]): Work {
  const to = new Map(gone.map((entry, i) => [entry.key, come[i]]));
  const next = withEntries(work, (list) => list.map((entry) => to.get(entry.key) ?? entry));
  return withLeft(work, next, { leftOut: gone.length, gone: gone.map((entry) => [ticketOf(entry.file), lastDay(entry)] as const) });
}

/** A swap that can be taken back. `was`: the work before it, which holds what was paid for. */
export type Swapped = { gone: Entry[]; come: Entry[]; was: Work };

/** Taken back: the old tickets are in their places again, with what was read of them and the report made of it. */
export function swapBack(work: Work, { gone, come, was }: Swapped): Work {
  const paid = after(was, was).kept!;
  return swapTickets({ ...work, kept: { read: { ...paid.read, ...work.kept?.read }, groups: work.kept?.groups ?? paid.groups } }, come, gone);
}

/** The kinds of conversations, two or more, that are all with one of our people: what comes up in them can't be told from that person's habit. */
export function withOneOnly(conversations: readonly (Pick<Conversation, "type" | "person"> & { /** How many of our people speak in it. */ ours: number })[]): Conversation["type"][] {
  return (["sales", "service"] as const).filter((type) => {
    const these = conversations.filter((c) => c.type === type);
    const people = these.map((c) => fold(c.person));
    return people.length > 1 && these.every((c) => c.ours === 1) && people[0] !== "" && new Set(people).size === 1;
  });
}

/** How many conversations stand behind what is still to be read: one may be sent in two parts. */
export const conversationsIn = (pieces: readonly Piece[]): number => new Set(pieces.map(({ key, of = key }) => of)).size;

export const waitingOf = (work: Work): Piece[] => work.entries.filter(isUsable).flatMap(piecesOf).filter((piece) => !work.read[piece.key]);

/** The team's list, and names that the description itself holds in the older form ("Our team: ..."). */
export const teamIn = (work: Pick<Work, "description" | "people">): Member[] => {
  const all = [...work.people.map(({ name, role, owner }) => ({ name: typedName(name), role, ...(owner ? { owner } : {}) })).filter(({ name }) => name), ...teamOf(work.description)];
  return all.filter((member, i) => all.findIndex((other) => fold(other.name) === fold(member.name)) === i);
};

export const conversationIn = (piece: Piece): Conversation => conversationOf(piece.draft!, piece.key);

export const choose = (entry: Entry, ours: readonly string[], team: readonly Member[]): Entry => ({ ...entry, checked: true, draft: chooseOurs(entry.draft!, ours, team) });

/** A side ticked in one conversation is ticked in every other that has none yet and holds the same name: a business writes under one name everywhere. */
export function alsoOurs(entries: readonly Entry[], next: Entry, team: readonly Member[]): Entry[] {
  const before = entries.find((entry) => entry.key === next.key)?.draft?.ours ?? [];
  const added = next.draft?.oursBy === "chosen" ? next.draft.ours.filter((name) => !before.includes(name)) : [];
  return entries.map((entry) => {
    if (entry.key === next.key) return next;
    const same = entry.draft?.oursBy === "none" ? entry.draft.speakers.filter((speaker) => added.includes(speaker)) : [];
    return same.length > 0 && same.length < entry.draft!.speakers.length ? choose(entry, same, team) : entry;
  });
}

/** A short exchange, a short call or a message nobody answered can be read all the same, when the person says so. */
export function canReadAsIs(entry: Entry, team: readonly Member[]): boolean {
  const needs = needsOf(entry);
  const short = needs === "short_call" || ((needs === "short_chat" || needs === "one_speaker") && isShortForm(entry.draft!));
  return short && !entry.draft!.speakers.every((speaker) => memberOf(speaker, team));
}

export function asItIs(entry: Entry): Entry {
  const draft = entry.draft!;
  return { ...entry, checked: true, draft: { ...draft, alone: true, customer: draft.customer || bare(draft.speakers.find((speaker) => !draft.ours.includes(speaker)) ?? "") } };
}

/** Words that a firm's name has and a person's has not. */
const FIRM = /(^|\s)(ltd|limited|llc|inc|gmbh|plc|company|shop|studio|salon|store|services?|support|team|reception|office|cycles|grooming|school|hotel|garage|clinic|centre|center|lettings|bakery|cafe)(\.?)($|\s)|&/;
/** Many chat programs show the business under its own name. That is nobody's name: it counts for no single person (rule 15). */
export function isFirm(name: string, description: string, team: readonly Member[]): boolean {
  const said = fold(name).trim();
  if (said.length < 3 || memberOf(name, team)) return false;
  return (said.includes(" ") && FIRM.test(said)) || ` ${fold(description).replace(/[^\p{L}\p{N}]+/gu, " ")} `.includes(` ${said.replace(/[^\p{L}\p{N}]+/gu, " ")} `);
}
const personIn = <T extends { person?: string }>(one: T, description: string, team: readonly Member[]): T => (one.person && isFirm(one.person, description, team) ? { ...one, person: "" } : one);

/**
 * A customer may talk about one of ours who is not on the line: what they say then is about that person, for the one-person rule. A review or
 * a form is read whole. With one of ours on the line, a name said in passing moves nothing: only a complaint about how they were treated, or
 * words that say "he" or "she", are moved.
 */
function namedIn<T extends { who: string; kind: string; quote: string; lines: readonly string[]; person?: string }>(moment: T, lines: readonly Line[], team: readonly Member[]): T {
  if (moment.who !== "customer") return moment;
  const speaking = new Set(lines.flatMap((line) => memberOf(line.speaker, team)?.member.name ?? []));
  const treated = moment.kind === "poor_handling" || /\b(he|she|him|her|his|hers)\b/i.test(moment.quote);
  if (speaking.size > 0 && !treated) return moment;
  const named = (text: string) => team.filter((member) => !speaking.has(member.name) && hideTeam(text, [member]) !== text);
  // The quote's own line first, then what the customer said before it: "he" is the one named last.
  const before = lines.slice(0, lines.findIndex((line) => line.id === moment.lines.at(-1)) + 1).filter((line) => line.role === "customer");
  const found = [moment.quote, ...before.map((line) => line.text).reverse()].map(named).find((names) => names.length > 0);
  return found?.length === 1 ? { ...moment, person: found[0].name } : moment;
}

/** "G. Pollinger" is Gareth Pollinger, when no other customer could be. */
/** "GazP" and "Gareth Pollinger": one name has only the initial of the other's surname, and the first names begin alike. Only asked about, never merged by code. */
export function looksAlike(a: string, b: string): boolean {
  const words = (name: string) => name.replace(/(\p{Ll})(\p{Lu})/gu, "$1 $2").split(/[\s._]+/u).filter(Boolean).map(fold);
  const [x, y] = [words(a), words(b)];
  if (x.length !== 2 || y.length !== 2) return false;
  return (x[1].length === 1) !== (y[1].length === 1) && x[1][0] === y[1][0] && x[0] !== y[0] && x[0].slice(0, 2) === y[0].slice(0, 2);
}

/** The fuller name that this file's customer may stand for: asked on the short one's row only. */
export function alikeOf(entries: readonly Entry[], entry: Entry): string | undefined {
  const mine = entry.draft ? bare(entry.draft.customer) : "";
  return entries.map((other) => (other.draft ? bare(other.draft.customer) : "")).find((name) => name.length > mine.length && looksAlike(mine, name));
}

export function fullName(name: string, all: readonly string[]): string {
  const [, initial, last] = /^(\p{L})\.?\s+(\p{L}[\p{L}'’-]+)$/u.exec(name.trim()) ?? [];
  if (!initial) return name;
  const found = all.filter((other) => {
    const [first, ...rest] = other.trim().split(/\s+/);
    return first.replace(/\.$/, "").length > 1 && fold(rest.join(" ")) === fold(last) && fold(first)[0] === fold(initial);
  });
  return new Set(found.map(customerKey)).size === 1 ? found[0] : name;
}

/** The same report with its customers as "Customer 1", "Customer 2", for showing it to the team. The words inside the conversations stay. */
export function numbered(study: Study): Study {
  const keys = [...new Set(study.conversations.map((c) => customerKey(c.customer)))];
  const conversations = study.conversations.map((c) => {
    const name = REPORT.numbered(keys.indexOf(customerKey(c.customer)) + 1);
    // A file's name can say who the customer is (PQ-88).
    return { ...c, file: undefined, customer: name, lines: c.lines.map((line) => (line.role === "customer" ? { ...line, speaker: name } : line)) };
  });
  return { ...study, conversations };
}

// What goes to the server. The names of the team, the customer's name, the date and the file's name stay here.

export function readBody(work: Work, piece: Piece): string {
  const { id, type, result } = conversationIn(piece);
  return JSON.stringify({ business: businessFor(work), conversation: { id, type, result, ...(piece.draft!.alone ? { alone: true } : {}), lines: linesOf(piece.draft!).map(({ role, text }) => ({ role, text })) } });
}

/** Our people: the team's list, and whom the person chose by hand without being in it. A label such as "Speaker 1" is no name. */
const withChosen = (team: readonly Member[], speakers: readonly string[]): Member[] => [...team, ...[...new Set(speakers.map((speaker) => nameIn(bare(speaker))))].filter(Boolean).map((name) => ({ name, role: "" as const }))];

/** What the AI is told of the business: the description without the line that names the team, without their names, addresses and numbers. */
export const businessFor = (work: Work): string =>
  redactText(withoutTeam(work.description, withChosen(teamIn(work), work.entries.flatMap((entry) => (entry.draft?.oursBy === "chosen" ? entry.draft.ours : []))))).text.trim();

export function groupBody(work: Work): string {
  const types = new Map(work.entries.flatMap((entry) => (entry.draft ? [[entry.key, entry.draft.type] as const] : [])));
  const moments = momentsIn(work).map(({ id, kind, who, summary, conversation }) => ({ id, kind, who, summary: summary.slice(0, 600), type: types.get(conversation)! }));
  return JSON.stringify({ business: businessFor(work), moments });
}

const momentsIn = (work: Work): Moment[] => work.entries.flatMap((entry) => readIn(work, entry).flatMap((read) => read.moments));

const readIn = (work: Work, entry: Entry): Read[] => piecesOf(entry).flatMap((piece) => work.read[piece.key] ?? []);

const readAnswer = momentsSchema.extend({ dropped: z.number().int().nonnegative() });
const groupAnswer = z.object({ groups: z.array(z.object({ title: z.string().min(1), fix: z.enum(FIXES), momentIds: z.array(z.string()), question: z.string(), fact: z.string() })) });

/** A number for some words, the same every time (FNV-1a). */
const hashOf = (text: string): string => {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
  return (hash >>> 0).toString(36);
};

/** The server's answer for one conversation. A moment's id comes from its words, so that a mark never moves to other words when a conversation is read again. Every quote is looked for again here, and the names of our people are hidden. */
export function takeMoments(work: Work, { key, of = key, skip = 0, shift = 0, draft }: Piece, answer: unknown): Read {
  const said = readAnswer.parse(answer);
  const { moments, dropped } = checkMoments(said.moments, conversationIn({ key, draft }), teamIn(work));
  const at = (line: string) => Number(line.slice(1));
  // What stands only in the lines sent for the sense was read before.
  const fresh = moments.filter((m) => m.lines.some((line) => at(line) > skip));
  return { moments: fresh.map((m) => ({ ...m, conversation: of, lines: m.lines.map((line) => `L${at(line) + shift}`), id: `${key}-${hashOf(`${m.kind} ${m.quote}`)}` })), dropped: dropped + said.dropped };
}

export const takeGroups = (work: Work, answer: unknown): Group[] =>
  checkGroups({ problems: groupAnswer.parse(answer).groups.map(({ momentIds, ...group }) => ({ ...group, moment_ids: momentIds })) }, momentsIn(work), businessFor(work), teamIn(work));

/** With nothing but good answers there is nothing to group. */
export const hasProblems = (work: Work): boolean => momentsIn(work).some((m) => m.kind !== "good_answer");

export type Refusal = { status: number; message: string };
const refusalSchema = z.object({ message: z.string() });

/** One request. A refusal is the server's own sentence; what cannot be reached at all throws. A page in place of an answer is the host's, for a request that took too long. */
export async function ask(path: typeof READ_PATH | typeof GROUP_PATH, body: string, code: string): Promise<{ answer: unknown } | Refusal> {
  const response = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json", [CODE_HEADER]: code }, body });
  const answer: unknown = await response.json().catch(() => null);
  if (response.ok) return { answer };
  return { status: response.status, message: refusalSchema.safeParse(answer).data?.message ?? WORK.noAnswer };
}

const momentSchema: z.ZodType<Moment> = z.object({
  id: z.string(),
  conversation: z.string(),
  kind: z.enum(MOMENT_KINDS),
  who: z.enum(["customer", "us"]),
  quote: z.string(),
  lines: z.array(z.string()),
  summary: z.string(),
  severity: z.enum(["high", "medium", "low"]),
  person: z.string().optional(),
});
const draftSchema: z.ZodType<Draft> = z.object({
  file: z.string(),
  format: z.enum(["text", "vtt", "srt", "email"]),
  turns: z.array(z.object({ speaker: z.string(), text: z.string(), start: z.string().optional(), left: z.boolean().optional() })),
  messages: z.number(),
  speakers: z.array(z.string()),
  guessed: z.boolean().optional(),
  type: z.enum(["sales", "service"]),
  date: z.string(),
  result: z.enum(["won", "lost", "open", ""]),
  customer: z.string(),
  ours: z.array(z.string()),
  person: z.string(),
  oursBy: z.enum(["full", "first", "none", "chosen"]),
  check: z.array(z.string()),
  called: z.object({ from: z.string(), to: z.string() }).optional(),
  several: z.boolean().optional(),
  alone: z.boolean().optional(),
  attached: z.array(z.string()).optional(),
  desk: z.object({ agent: z.string(), left: z.object({ notes: z.number(), auto: z.number(), unknown: z.number(), empty: z.number() }) }).optional(),
});
const readSchema = z.object({ moments: z.array(momentSchema), dropped: z.number() });
const groupSchema = z.object({ title: z.string(), fix: z.enum(FIXES), momentIds: z.array(z.string()), question: z.string(), fact: z.string() });
const workSchema = z.object({
  description: z.string(),
  people: z.array(z.object({ name: z.string(), role: z.enum(["sales", "service", ""]), owner: z.boolean().optional() })).optional(),
  entries: z.array(z.object({ key: z.string(), file: z.string(), draft: draftSchema.nullable(), bad: z.enum(["empty", "not_text", "too_big", "unreadable", "twice", "table", "zip", "mail", "sent", "desk", "desk_empty", "broken", "big_export", "copy"]).nullable(), checked: z.boolean(), chat: z.string().optional(), undated: z.boolean().optional(), same: z.string().optional(), grown: z.array(z.object({ id: z.number(), at: z.number().nullable(), added: z.number(), apart: z.boolean() })).optional() }).refine((entry) => entry.bad !== null || entry.draft !== null)),
  read: z.record(z.string(), readSchema),
  failed: z.array(z.string()),
  leftOut: z.number().int().nonnegative().optional(),
  left: z.record(z.string(), z.string()).optional(),
  unused: z.number().int().nonnegative().optional(),
  groups: z.array(groupSchema).nullable(),
  kept: z.object({ read: z.record(z.string(), z.object({ of: z.string(), read: readSchema })), groups: z.object({ groups: z.array(groupSchema), of: z.record(z.string(), z.string()), without: z.array(z.string()) }).nullable() }).optional(),
});

/** What is saved, or null when it cannot be read. */
export function parseWork(text: string | null): Work | null {
  if (text === null) return NO_WORK;
  try {
    const { people, ...work } = workSchema.parse(JSON.parse(text));
    if (people) return { ...work, people };
    // Saved before the team had a list of its own (PQ-67): it moves out of the description. A report that is finished stays whole.
    const moved = moveTeam(work.description);
    const entries = work.entries.map((entry) => (work.read[entry.key] && entry.draft && daysToAsk(entry.draft) ? { ...entry, undated: true } : entry));
    return { ...work, entries, people: moved?.team ?? [], description: moved?.rest ?? work.description };
  } catch {
    // Not what this version saves. The page says so and offers to delete it.
    return null;
  }
}

// What the page shows.

/** A finished reading: the visitor's own, or the example's. `lines` may come later (the example's do). */
export type Study = { team: Member[]; conversations: Conversation[]; moments: Moment[]; groups: Group[]; dropped: number; /** Conversations that could not be read. */ failed: number; /** Those of which only the newest messages could not be read. */ partly?: number; /** What is not in the report at all, and which of a help desk's tickets are in it. */ outside?: { over: number; unusable: number; tickets?: Tickets } };

/**
 * A study as a report may show it: no name of one of our people in a quote, a summary, a title or a line. Our own speakers have a label in
 * place of their name; who they are stays in `person`, which only code counts with.
 */
export function hideNames(study: Study): Study {
  const chosen = study.conversations.flatMap((c) => [c.person, ...c.lines.filter((line) => line.role === "interviewer").map((line) => bare(line.speaker))]);
  const team = withChosen(study.team, chosen);
  const theirs = new Map(study.conversations.map((c) => [c.id, [...new Set(c.lines.filter((line) => line.role === "customer").map((line) => line.speaker))]]));
  const hide = (text: string, id: string) => hideTeam(text, team, theirs.get(id));
  // A customer who is called exactly like one of ours can't keep the name: nobody could tell that it isn't our person.
  const all = [...new Set(study.conversations.map((c) => c.customer))];
  const alike = all.filter((customer) => team.some((member) => fold(member.name) === fold(customer)));
  const free = all.map((_, i) => REPORT.unnamed(i + 1)).filter((name) => !all.includes(name));
  const customerOf = (customer: string) => (alike.includes(customer) ? free[alike.indexOf(customer)] : customerOnly(customer, team) || customer);
  const unnamed = new Set(study.conversations.map((_, i) => REPORT.unnamed(i + 1)));
  return {
    ...study,
    conversations: study.conversations.map((c) => {
      const customer = customerOf(c.customer);
      // Only a chat without a name shows its file (PQ-88): the name of a file can hold more than the report may.
      const file = c.file && unnamed.has(customer) ? hide(fileShown(c.file), c.id) : undefined;
      return { ...c, customer, file, lines: c.lines.map((line) => ({ ...line, speaker: line.role === "customer" ? line.speaker : "", text: hide(line.text, c.id) })) };
    }),
    moments: study.moments.map((m) => ({ ...m, quote: hide(m.quote, m.conversation), summary: hide(m.summary, m.conversation) })),
    groups: study.groups.map((g) => ({ ...g, title: hideTeam(g.title, team), question: hideTeam(g.question, team), fact: hideTeam(g.fact, team) })),
  };
}

/** "+44 7700 900123" or an email address, and no name beside it. */
const isNumberOnly = (customer: string): boolean => {
  const hidden = redactText(customer).text;
  return hidden !== customer && !/\p{L}{2}/u.test(hidden.replaceAll(EMAIL_REMOVED, "").replaceAll(PHONE_REMOVED, ""));
};
// "+44 7700 900123" and "07700 900123" are one number.
const sameNumber = (customer: string): string => (customer.includes("@") ? fold(customer) : customer.replace(/\D/g, "").slice(-9));

/** The moments of a reading as they stand in their conversation, each once and on the right side. Kept in a browser or a file since they were read, so nothing in them is believed. `taken`: the ids that are used. */
export function trueMoments(moments: readonly Moment[], conversation: Pick<Conversation, "id" | "lines">, taken: Set<string>): Moment[] {
  const seen = new Set<string>();
  return moments.flatMap((m) => {
    const side = SIDE[m.kind];
    const found = m.conversation === conversation.id && !taken.has(m.id) && (!side || side === m.who) ? standing(m, conversation.lines) : null;
    const same = found && JSON.stringify([m.kind, found]);
    if (!found || seen.has(same!)) return [];
    seen.add(same!);
    taken.add(m.id);
    return [{ ...m, ...found }];
  });
}

/** Each moment in one problem only, and a fact only when it stands in the description. */
export function trueGroups(groups: readonly Group[], known: ReadonlySet<string>, business: string): Group[] {
  const used = new Set<string>();
  return groups.flatMap((group) => {
    const momentIds = group.momentIds.filter((id) => known.has(id) && !used.has(id) && used.add(id));
    return momentIds.length > 0 ? [{ ...group, momentIds, fact: group.fact && findQuote(business, group.fact) ? group.fact : "" }] : [];
  });
}

/** Of a help desk's tickets: how many are read, of how many found, and the days they cover (PQ-90). `newest`: they are the newest of those found. `newer`: some that did not fit are newer than one in the list. */
export type Tickets = { read: number; found: number; from: string; to: string; newest: boolean; newer: boolean };

/** `entries`: those that are read, or will be. Null: none of them is a ticket. */
export function ticketsOf(work: Work, entries: readonly Entry[]): Tickets | null {
  const isTicket = (entry: Entry) => !!entry.draft?.desk;
  const listed = work.entries.filter(isTicket);
  const read = entries.filter(isTicket);
  if (read.length === 0) return null;
  const left = Object.values(work.left ?? {});
  const days = read.flatMap((entry) => entry.draft!.turns.map((turn) => dateIn(turn.start ?? ""))).filter(Boolean).sort();
  const oldest = listed.map((entry) => lastDayOf([entry.draft!])).filter(Boolean).sort()[0] ?? "";
  const newer = !!oldest && left.some((day) => day > oldest);
  return { read: read.length, found: listed.length + left.length, from: days[0] ?? "", to: days.at(-1) ?? "", newest: !newer && read.length === listed.length, newer };
}

export function studyOf(work: Work): Study {
  const without = work.entries.filter((entry) => piecesOf(entry).some((piece) => work.failed.includes(piece.key)));
  const entries = work.entries.filter((entry) => isUsable(entry) && isRead(work, entry));
  // A customer who is only a number or an address keeps neither, and is still one customer and not another.
  const unnamed = [...new Set(entries.map((entry) => entry.draft!.customer).filter(isNumberOnly).map(sameNumber))];
  const conversations = entries.map((entry) => ({ ...conversationIn(entry), file: entry.draft!.file, ...(isNumberOnly(entry.draft!.customer) ? { customer: REPORT.unnamed(unnamed.indexOf(sameNumber(entry.draft!.customer)) + 1) } : {}) }));
  // Who of ours said it is worked out from the team as it is now: somebody may have been added since.
  const team = teamIn(work);
  const reads = entries.map((entry) => readIn(work, entry));
  const known = new Set<string>();
  const moments = conversations.flatMap((c, i) => trueMoments(reads[i].flatMap((read) => read.moments), c, known).map((m) => namedIn(personIn({ ...m, person: undefined, ...speakerOf(m, c.lines, team) }, work.description, team), c.lines, team)));
  const groups = trueGroups(work.groups ?? [], known, businessFor(work));
  const dropped = reads.flat().reduce((sum, read) => sum + read.dropped + read.moments.length, 0) - moments.length;
  const unusable = work.entries.filter((entry) => !isUsable(entry) && needsOf(entry) !== "twice" && needsOf(entry) !== "same").length + (work.unused ?? 0);
  const tickets = ticketsOf(work, entries);
  return hideNames({ outside: { over: work.leftOut ?? 0, unusable, ...(tickets ? { tickets } : {}) }, team: teamIn(work), conversations: conversations.map((c) => ({ ...personIn(c, work.description, team), customer: fullName(c.customer, conversations.map((one) => one.customer)) })), moments, groups, dropped, failed: without.filter((entry) => !isRead(work, entry)).length, partly: without.filter((entry) => isRead(work, entry)).length });
}

/** The most main problems the report shows. */
export const MAX_MAIN = 5;

export type Model = { study: Study; report: Report; /** The main problems shown, and those past the fifth. */ top: Problem[]; more: Problem[]; byId: Map<string, Conversation>; /** The quotes under the owner's own points (PQ-85): where our side speaks in one, it is "you". */ yours: ReadonlySet<string> };

export function modelOf(study: Study): Model {
  const report = buildReport(study.conversations, study.moments, study.groups, study.team.find((member) => member.owner)?.name);
  const yours = new Set([...report.main, ...report.once].flatMap((p) => (p.yours ? [...p.moments, ...p.good].map((m) => m.id) : [])));
  return { study, report, top: report.main.slice(0, MAX_MAIN), more: report.main.slice(MAX_MAIN), byId: new Map(study.conversations.map((c) => [c.id, c])), yours };
}

export const seenWith = (model: Model, problem: Problem) =>
  (["sales", "service"] as const).flatMap((role) => {
    const people = peopleOf(problem, model.study.conversations, model.study.team, role);
    // "1 of 5" points at one person (rule 14).
    return people && people.seen > 1 ? [{ role, ...people }] : [];
  });

const WEIGHT = { high: 3, medium: 2, low: 1 } as const;

/** The two quotes that show a problem best: a customer's words first, the most serious, from two different customers when there are two. */
export function twoQuotes(model: Model, problem: Problem): Moment[] {
  const customer = (m: Moment) => customerKey(model.byId.get(m.conversation)!.customer);
  const order = [...problem.moments].sort((a, b) => Number(b.who === "customer") - Number(a.who === "customer") || WEIGHT[b.severity] - WEIGHT[a.severity]);
  const second = order.find((m) => customer(m) !== customer(order[0])) ?? order[1];
  return [order[0], second].filter(Boolean);
}
