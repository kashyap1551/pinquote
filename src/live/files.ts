import { chooseDays, chooseOurs, daysToAsk, decodeText, DESK_FILE, isBroken, joinChat, lastDayOf, MAX_FILES, messagesIn, ticketOf, readAll, readDrafts, splitChat, type Draft, type Order } from "../lib/business/conversation";
import { isReportCopy, type Totals } from "../lib/transcript/desk";
import { OUR_RECORDING } from "../app/wording";
import { transcriptText, type Marked } from "../lib/audio/units";
import { bare, memberOf, type Member } from "../lib/business/team";
import { ownAddresses, readEml, type Mail } from "../lib/transcript/eml";
import type { Turn } from "../lib/transcript/parse";
import { MAX_CHARACTERS } from "../lib/transcript/gate";
import { isZip, textsIn } from "./zip";
import { againOf, type Again } from "../lib/business/again";
import { piecesOf, type Entry, isFirm } from "./business";

// Files become entries (PQ-60). One that cannot be read says why and stops no other.

/** A longer file is no single conversation: times and headings take room beside the words. */
export const MAX_BYTES = MAX_CHARACTERS * 8;
/** Of a chat or a table, which can hold many conversations, this much is read. */
const MAX_FILE_BYTES = 4_000_000;
/** A saved email can carry photos, and a help desk's file much beside its words; only the words are kept. */
const MAX_MAIL_BYTES = 20_000_000;
const limitOf = (name: string) => (/\.eml$/i.test(name) || DESK_FILE.test(name) ? MAX_MAIL_BYTES : MAX_FILE_BYTES);
/** One saved email is a conversation of its own, though only its sender speaks in it. */
function asMail(draft: Draft, attached: string[], team: readonly Member[]): Draft {
  const [only, more] = draft.speakers;
  const alone = !!only && !more && !memberOf(only, team);
  return { ...draft, ...(alone ? { alone, customer: bare(only) } : {}), ...(attached.length > 0 ? { attached: attached.slice(0, 20).map((name) => name.slice(0, 100)) } : {}) };
}
/** So many conversations of one table are looked at. The list is full long before. */
const MAX_COMPARED = 2_000;
/** All the text of one .zip: a small one can name the same large file a thousand times. */
const MAX_UNPACKED = 20_000_000;
/** Media in a chat's .zip can be large; only its text is unpacked. */
const MAX_ZIP_BYTES = 200_000_000;

/** `arrayBuffer` gives null for a file of a .zip that holds too much. */
type Source = Pick<File, "name" | "size"> & { arrayBuffer: () => Promise<ArrayBuffer | null>; damaged?: true };

/** A .zip as the text files in it, named after it when it holds one. */
async function unpacked(file: File | Source): Promise<Source[]> {
  if (!/\.zip$/i.test(file.name)) return [file];
  const damaged: Source[] = [{ name: file.name, size: 0, arrayBuffer: file.arrayBuffer, damaged: true }];
  if (file.size > MAX_ZIP_BYTES) return damaged;
  try {
    const bytes = new Uint8Array((await file.arrayBuffer())!);
    const texts = isZip(bytes) ? textsIn(bytes, MAX_MAIL_BYTES) : [];
    if (texts.length === 0) return damaged;
    let room = MAX_UNPACKED;
    const unpack = async (read: () => Promise<Uint8Array<ArrayBuffer>>) => {
      if (room <= 0) return null;
      const text = await read();
      room -= text.length;
      return text.buffer;
    };
    return texts.map(({ name, read }) => ({ name: texts.length === 1 ? `${file.name.replace(/\.zip$/i, "")}.${name.split(".").at(-1)}` : name, size: 0, arrayBuffer: () => unpack(read) }));
  } catch {
    return damaged;
  }
}

/** What was in the chosen files, before it has a place in the list. */
export type Found = { file: string; bad: Entry["bad"]; drafts: Draft[]; mail?: Mail; /** Of a help desk's file: what was read and what was left out (PQ-86). */ totals?: Totals };

export async function readFiles(files: readonly Source[], team: readonly Member[]): Promise<Found[]> {
  const found: Found[] = [];
  for (const file of (await Promise.all(files.map(unpacked))).flat()) {
    const bad = (why: Entry["bad"], totals?: Totals) => found.push({ file: file.name, bad: why, drafts: [], ...(totals ? { totals } : {}) });
    try {
      const held = file.damaged || file.size > limitOf(file.name) ? null : await file.arrayBuffer();
      const bytes = held && new Uint8Array(held);
      // PQ-91: an export of a help desk cannot be split by hand into conversations; it can be made shorter.
      const tooBig = DESK_FILE.test(file.name) || /\.(csv|tsv)$/i.test(file.name) ? "big_export" : "too_big";
      const read = file.damaged ? "zip" : !bytes || bytes.length > limitOf(file.name) ? tooBig : decodeText(bytes);
      if (typeof read === "string") {
        bad(read);
        continue;
      }
      // As a mail program saves it (PQ-82). A thread that was copied into a file by hand has no such headers and goes the usual way.
      if (/\.eml$/i.test(file.name) && /^(received|delivered-to|mime-version|content-transfer-encoding|content-type|return-path|message-id):/im.test(read.text.slice(0, 20_000))) {
        const mail = readEml(bytes!);
        const drafts = mail && readDrafts(file.name, mail.text, team);
        if (!drafts || drafts.length === 0) bad("mail");
        else found.push({ file: file.name, bad: null, drafts: drafts.map((draft) => asMail(draft, mail.attached, team)), mail });
        continue;
      }
      const json = DESK_FILE.test(file.name);
      if (json && isReportCopy(read.text)) {
        bad("copy");
        continue;
      }
      const { drafts, totals } = readAll(file.name, read.text, team) ?? {};
      if (!drafts) bad(isBroken(file.name, read.text) ? "broken" : json ? "desk" : "table");
      else if (drafts.length === 0) bad(totals ? "desk_empty" : "table", totals);
      // A help desk's file holds far more than its words: its length says nothing about one ticket.
      else if (drafts.length === 1 && !json && bytes!.length > MAX_BYTES && !daysToAsk(drafts[0])) bad("too_big");
      else found.push({ file: file.name, bad: null, drafts, ...(totals ? { totals } : {}) });
    } catch {
      bad("unreadable");
    }
  }
  // A mail the business sent holds no customer's words: the reply is read without what it quotes.
  const own = ownAddresses(found.flatMap(({ mail }) => mail ?? []));
  return found.map(({ mail, ...one }) => {
    const sender = one.drafts[0]?.speakers[0] ?? "";
    const ours = !!mail && !!sender && (own.has(mail.from) || !!memberOf(sender, team) || isFirm(sender, "", team));
    return ours ? { file: one.file, bad: "sent" as const, drafts: [] } : one;
  });
}

/** Whether something was read under this key: what was read stays, and only what is new is sent. */
type IsRead = (key: string) => boolean;

/** Gives what was found its place in the list. A chat that is there already grows, or the row asks (PQ-72). `gone`: the tickets of a help desk that did not fit, each as its number and last day (PQ-90). `spare`: the same tickets whole, without a key, for the person who would rather read the newer ones (PQ-92). */
export function place(entries: readonly Entry[], found: readonly Found[], isRead: IsRead = () => false): { entries: Entry[]; leftOut: number; gone: [string, string][]; spare: Entry[] } {
  let list = [...entries];
  let leftOut = 0;
  const gone: [string, string][] = [];
  const spare: Entry[] = [];
  const drop = (parts: readonly Draft[]) => {
    const [draft] = parts;
    const { desk, file } = draft;
    if (!desk || !ticketOf(file)) return;
    gone.push([ticketOf(file), lastDayOf(parts)]);
    spare.push({ key: "", file, draft, bad: null, checked: false });
  };
  for (const [at, { file, bad, drafts }] of found.entries()) {
    // The parts of a divided chat are one; the conversations of a table are not.
    const talks: Draft[][] = bad ? [] : drafts.length > 1 && drafts[1].file === drafts[0].file ? [drafts] : drafts.map((draft) => [draft]);
    if (bad) {
      if (list.length >= MAX_FILES) leftOut++;
      else list.push({ key: `c${nextKey(list)}`, file, draft: null, bad, checked: false });
    }
    // One program wrote the table: its conversations are different ones, however alike they begin.
    const there = new Set(talks.length > 1 ? list.map((entry) => entry.key) : []);
    const numbers = new Set(talks.length > MAX_COMPARED ? list.map((entry) => ticketOf(entry.file)).filter(Boolean) : []);
    // More than the list holds: the newest are kept, in the table's own order. shortcut: by the last day of each; without days, the first ones.
    // A long table takes only the room that the files after it leave: a single thread is not pushed out by its thousandth row.
    const others = found.slice(at + 1).filter((one) => one.drafts.length === 1 || (one.drafts.length > 1 && one.drafts[1].file === one.drafts[0].file)).length;
    const space = Math.max(0, MAX_FILES - list.length - others);
    const newest = talks.length > 1 && talks.length > space ? new Set(talks.map((parts, i) => ({ i, day: lastDayOf(parts) })).sort((a, b) => b.day.localeCompare(a.day) || a.i - b.i).slice(0, space).map(({ i }) => i)) : null;
    for (const [n, parts] of talks.entries()) {
      // One that did not make it in is left out, unless it is one that is there and may have grown.
      if (newest && !newest.has(n) && !numbers.has(ticketOf(parts[0].file)) && (n >= MAX_COMPARED || !list.some((entry) => entry.file === parts[0].file))) {
        leftOut++;
        drop(parts);
        continue;
      }
      // Later in the table only what has the number of one that is there: it may have grown.
      // The newest that the list takes are read wherever they stand (PQ-91): a long export is often saved oldest first.
      if (n >= MAX_COMPARED && !newest?.has(n) && !numbers.has(ticketOf(parts[0].file))) {
        leftOut++;
        drop(parts);
        continue;
      }
      const whole = parts.length > 1 ? joinChat(parts) : parts[0];
      const old = whole.turns.length > 0 ? oldOf(talks.length > 1 ? list.filter((entry) => there.has(entry.key)) : list, whole) : null;
      if (old?.again.kind === "same" && old.again.added > 0) {
        list = grow(list, old, whole, isRead);
        continue;
      }
      const next: Entry[] = !old ? entriesOf(parts, nextKey(list)) : [{ key: `c${nextKey(list)}`, file: whole.file, checked: false, ...(old.again.kind === "ask" ? { draft: whole, bad: null, same: old.chat[0].key } : { draft: null, bad: "twice" }) }];
      const room = Math.max(0, MAX_FILES - list.length);
      leftOut += Math.max(0, next.length - room);
      for (const entry of next.slice(room)) if (entry.draft) drop([entry.draft]);
      list.push(...next.slice(0, room));
    }
  }
  return { entries: list, leftOut, gone, spare };
}

export const addFiles = async (entries: readonly Entry[], files: readonly Source[], team: readonly Member[], isRead?: IsRead) => place(entries, await readFiles(files, team), isRead);

const nextKey = (entries: readonly Entry[]): number => Math.max(0, ...entries.map((entry) => Number(entry.key.slice(1)))) + 1;

type Old = { chat: Entry[]; draft: Draft; again: Again };

const chatOf = (entries: readonly Entry[], entry: Entry): Entry[] => (entry.chat ? entries.filter((other) => other.chat === entry.chat && other.draft && !other.same) : [entry]);
const wholeOf = (chat: readonly Entry[]): Draft => (chat.length > 1 ? joinChat(chat.map((entry) => entry.draft!)) : chat[0].draft!);

/** The same ticket of a help desk, saved again with all that stood there before (PQ-86): one message is enough, as the ticket has a number. */
function sameTicket(old: Draft, now: Draft): Again | null {
  const number = ticketOf(now.file);
  if (!old.desk || !now.desk || !number || ticketOf(old.file) !== number || old.turns.length > now.turns.length) return null;
  if (!old.turns.every((turn, i) => turn.text === now.turns[i].text && turn.start === now.turns[i].start)) return null;
  return { kind: "same", added: now.turns.length - old.turns.length, items: now.turns.map((turn, i) => ({ turn, old: i < old.turns.length ? i : null })), renamed: new Map(), days: null };
}

/** The conversation in the list that this one is, for sure or perhaps, or null. */
function oldOf(entries: readonly Entry[], draft: Draft): Old | null {
  let ask: Old | null = null;
  for (const entry of entries) {
    if (!entry.draft) continue;
    const chat = entry.same ? [entry] : chatOf(entries, entry);
    if (chat[0] !== entry) continue;
    const old = wholeOf(chat);
    const again = sameTicket(old, draft) ?? againOf(old, draft);
    // One that is asked about itself can only be there twice.
    if (again?.kind === "same" && (!entry.same || again.added === 0)) return { chat, draft: old, again };
    if (again && !entry.same && !ask) ask = { chat, draft: old, again };
  }
  return ask;
}

/** Once more than any before, so that one growth can be told from the next. */
const growthId = (entries: readonly Entry[]): number => Math.max(0, ...entries.flatMap((entry) => entry.grown?.map(({ id }) => id) ?? [])) + 1;

/** The list with a chat made longer. What stood there keeps its key, its corrections and, where nothing came between its messages, what was read. */
function grow(entries: readonly Entry[], { chat, again }: Old, now: Draft, isRead: IsRead): Entry[] {
  const { items, days, renamed } = again;
  const id = growthId(entries);
  const newcomers = (draft: Draft, turns: readonly Turn[], of: readonly string[]) => {
    const theirs = new Set(of.map((speaker) => renamed.get(speaker) ?? speaker));
    return [...new Set(turns.map((turn) => turn.speaker))].filter((speaker) => !draft.speakers.includes(speaker) && theirs.has(speaker));
  };
  /** One more customer in a table that does not say which messages belong together. */
  const another = (draft: Draft, turns: readonly Turn[]) => {
    const ours = [...draft.ours, ...now.ours.map((speaker) => renamed.get(speaker) ?? speaker)];
    return now.several === true && turns.some(({ speaker }) => !draft.speakers.includes(speaker) && !ours.includes(speaker));
  };
  const longer = (draft: Draft, turns: Turn[]): Draft => ({
    ...draft,
    ...(another(draft, turns) ? { several: true } : {}),
    ...(now.desk ? { desk: now.desk } : {}),
    turns,
    messages: messagesIn(draft.format, turns),
    speakers: [...new Set([...draft.speakers, ...turns.map((turn) => turn.speaker)])],
    ours: [...draft.ours, ...(draft.ours.length > 0 ? newcomers(draft, turns, now.ours) : [])],
    check: [...draft.check, ...(draft.ours.length > 0 ? newcomers(draft, turns, now.check) : [])],
  });
  // Each new message goes to the part whose messages stand before it.
  let before = 0;
  let next = 0;
  const changed = new Map<string, Entry[]>();
  for (const [n, one] of chat.entries()) {
    const draft = days ? chooseDays(one.draft!, days) : one.draft!;
    const end = before + draft.turns.length;
    const from = next;
    while (next < items.length && (items[next].old === null || items[next].old! < end)) next++;
    const mine = items.slice(from, next);
    before = end;
    const lastOld = mine.findLastIndex((item) => item.old !== null);
    const between = mine.slice(0, lastOld + 1).some((item) => item.old === null);
    const tail = mine.slice(lastOld + 1).length;
    if (!between && tail === 0 && !days) continue;
    const turns = mine.map((item) => item.turn);
    const whole = longer(draft, turns);
    // Only what comes after the last message can be a part of its own. A full list has no place for one: then the chat stays as it is.
    const parts = n === chat.length - 1 ? splitChat(whole, lastOld + 1) : [whole];
    const [first, ...rest] = entries.length + parts.length - 1 > MAX_FILES ? [whole] : parts;
    const checked = one.checked && whole.check.length === draft.check.length;
    const stood = between ? null : lastOld + 1;
    const added = messagesIn(draft.format, (stood === null ? mine.filter((item) => item.old === null) : mine.slice(stood)).map((item) => item.turn)) - rest.reduce((sum, part) => sum + part.messages, 0);
    // With new messages between the old ones nothing can be cut out again, and that part is read anew.
    const kept: Entry = { ...one, draft: first, checked, ...(added > 0 ? { grown: stood === null ? [{ id, at: null, added, apart: false }] : [...(one.grown ?? []), { id, at: stood, added, apart: isRead(piecesOf(one).at(-1)!.key) }] } : {}) };
    const mark = rest.length > 0 || one.chat ? { chat: one.chat ?? one.key } : {};
    const key = nextKey(entries);
    changed.set(one.key, [{ ...kept, ...mark }, ...rest.map((part, i): Entry => ({ key: `c${key + i}`, file: one.file, draft: { ...part, result: "" }, bad: null, checked, grown: [{ id, at: stood === null ? null : 0, added: part.messages, apart: false }], ...mark }))]);
  }
  return entries.flatMap((entry) => changed.get(entry.key) ?? [entry]);
}

/** The last time this chat grew, when it can be taken back: the row offers it. */
export function lastGrowth(entries: readonly Entry[], entry: Entry): { added: number; undo: boolean } | null {
  const mine = entry.grown?.at(-1);
  if (!mine) return null;
  const all = chatOf(entries, entry).flatMap((other) => other.grown?.at(-1) ?? []);
  const same = all.filter((growth) => growth.id === mine.id);
  // Taken back, the newer file needs a place of its own.
  const room = entries.length - same.filter((growth) => growth.at === 0).length + 1 <= MAX_FILES;
  return { added: mine.added, undo: room && same.every((growth) => growth.at !== null) && all.every((growth) => growth.id <= mine.id) };
}

/** Taken back: the old conversation is as it was, and the newer file stands beside it as one of its own. */
export function notTheSame(entries: readonly Entry[], key: string): Entry[] {
  const entry = entries.find((other) => other.key === key)!;
  if (entry.same) return tidy(entries.map((other) => (other === entry ? { ...other, same: undefined } : other)), key);
  const id = entry.grown!.at(-1)!.id;
  const chat = chatOf(entries, entry);
  const list = entries.flatMap((other): Entry[] => {
    const growth = chat.includes(other) && other.grown?.at(-1)?.id === id ? other.grown.at(-1)! : null;
    if (!growth) return [other];
    if (!growth.at) return [];
    const draft = other.draft!;
    const turns = draft.turns.slice(0, growth.at);
    const speaks = (speaker: string) => turns.some((turn) => turn.speaker === speaker);
    return [{ ...other, grown: other.grown!.length > 1 ? other.grown!.slice(0, -1) : undefined, draft: { ...draft, turns, messages: messagesIn(draft.format, turns), speakers: draft.speakers.filter(speaks), ours: draft.ours.filter(speaks), check: draft.check.filter(speaks) } }];
  });
  const next = nextKey(entries);
  return tidy([...list, { key: `c${next}`, file: entry.file, draft: wholeOf(chat), bad: null, checked: entry.checked }], `c${next}`);
}

/** What the question on a row is about: the file that is there, and how many messages would be new. */
export function maybeAdded(entries: readonly Entry[], entry: Entry): { file: string; added: number } | null {
  const old = entry.same && entries.find((other) => other.key === entry.same);
  return old ? { file: old.file, added: againOf(wholeOf(chatOf(entries, old)), entry.draft!, true)?.added ?? 0 } : null;
}

/** The person says that a conversation is one that is there. */
export function theSame(entries: readonly Entry[], key: string, isRead: IsRead): Entry[] {
  const entry = entries.find((other) => other.key === key)!;
  const list = entries.filter((other) => other !== entry);
  const chat = chatOf(list, list.find((other) => other.key === entry.same)!);
  const draft = wholeOf(chat);
  const again = againOf(draft, entry.draft!, true);
  if (!again) return notTheSame(entries, key);
  return again.added > 0 ? grow(list, { chat, draft, again }, entry.draft!, isRead) : list;
}

/** A conversation that was asked about and stands alone now is divided like any other. So is one whose question is about something that is gone. */
function tidy(entries: readonly Entry[], alone = ""): Entry[] {
  const keys = new Set(entries.map((entry) => entry.key));
  return entries.flatMap((entry): Entry[] => {
    if (entry.key !== alone && (!entry.same || keys.has(entry.same))) return [entry];
    const parts = splitChat(entry.draft!);
    if (parts.length === 1 || entries.length + parts.length - 1 > MAX_FILES) return [{ ...entry, same: undefined }];
    return entriesOf(parts, nextKey(entries)).map((part) => ({ ...part, checked: entry.checked }));
  });
}

/** Without one conversation. A question about the first part of a chat goes on about the part that is left. */
export function removeOne(entries: readonly Entry[], key: string): Entry[] {
  const chat = chatOf(entries, entries.find((entry) => entry.key === key)!);
  const other = chat.find((entry) => entry.key !== key)?.key;
  return tidy(entries.filter((entry) => entry.key !== key).map((entry) => (entry.same === key && other ? { ...entry, same: other } : entry)));
}

/** One entry for each conversation of a file. The parts of a divided chat have the same file's name and are marked as belonging together. */
const entriesOf = (drafts: readonly Draft[], next: number): Entry[] =>
  drafts.map((draft, i) => ({ key: `c${next + i}`, file: draft.file, draft, bad: null, checked: false, ...(drafts.length > 1 && draft.file === drafts[0].file ? { chat: `c${next}` } : {}) }));

/** Which part of a divided chat an entry is, or null. */
export function partOf(entries: readonly Entry[], entry: Entry): { n: number; of: number } | null {
  const parts = entry.chat && entry.draft ? entries.filter((other) => other.chat === entry.chat && other.draft) : [];
  return parts.length > 1 ? { n: parts.indexOf(entry) + 1, of: parts.length } : null;
}

/** The table a conversation comes from: "tickets.csv, 5521" is of "tickets.csv". */
const tableOf = (entry: Entry): string => /^.*\.[ct]sv(?=, )/i.exec(entry.file)?.[0] ?? "";

/** The person says how the days of a chat, or of a whole table, are written. Only now a chat can be divided. */
export function settleDays(entries: readonly Entry[], key: string, order: Order): Entry[] {
  const table = tableOf(entries.find((entry) => entry.key === key)!);
  /** A question about one that is divided now is about its first part. */
  const moved = new Map<string, string>();
  const settled = entries.flatMap((entry) => {
    if (!entry.draft || !(entry.key === key || (table && tableOf(entry) === table && daysToAsk(entry.draft)))) return [entry];
    const draft = chooseDays(entry.draft, order);
    const parts = table ? [draft] : splitChat(draft);
    if (parts.length === 1 || entries.length + parts.length - 1 > MAX_FILES) return [{ ...entry, draft }];
    moved.set(entry.key, `c${nextKey(entries)}`);
    return entriesOf(parts, nextKey(entries)).map((part) => ({ ...part, checked: entry.checked }));
  });
  return tidy(settled.map((entry) => (entry.same && moved.has(entry.same) ? { ...entry, same: moved.get(entry.same) } : entry)));
}

/** A chat that was divided, as one conversation again, in the place of its first part. */
export function joinParts(entries: readonly Entry[], chat: string): Entry[] {
  const parts = entries.filter((entry) => entry.chat === chat && entry.draft);
  return entries.flatMap((entry) => {
    if (entry.chat !== chat || !entry.draft) return [entry];
    if (entry !== parts[0]) return [];
    return [{ key: entry.key, file: entry.file, draft: joinChat(parts.map((part) => part.draft!)), bad: null, checked: parts.every((part) => part.checked) }];
  });
}

/** The words of a recording as a text file: one that is added like any other. */
export const recordingText = (units: readonly Marked[]): string => transcriptText(units, OUR_RECORDING.roles);

/** A recording that was written down and checked: from here on it is a text like the others, with the recording's own name. */
export async function readRecording(units: readonly Marked[], fileName: string, team: readonly Member[]): Promise<Found[]> {
  const found = await readFiles([new File([recordingText(units)], fileName)], team);
  return found.map((one) => ({ ...one, drafts: one.drafts.map((draft) => chooseOurs(draft, [OUR_RECORDING.roles.interviewer], team)) }));
}
