import { z } from "zod";
import { MAX_FILES, messagesIn, type Draft } from "../lib/business/conversation";
import { MAX_MOMENTS } from "../lib/business/limits";
import type { Moment } from "../lib/business/types";
import { businessFor, conversationIn, modelOf, needsOf, parseWork, piecesOf, studyOf, trueGroups, trueMoments, type Entry, type Work } from "./business";
import { lastGrowth, maybeAdded, partOf } from "./files";
import { parseNotes, type Notes } from "./notes";

// A copy of a report in one file (PQ-73), so that it can go to another device. A file that is opened is a stranger's: whatever it says is
// checked as if somebody had written it by hand, and every quote is looked for again in its conversation.

export const COPY_FILE = "pinquote-copy.json";
/** A browser keeps about 5 million characters for a site: a larger file can't be ours. */
export const MAX_COPY_BYTES = 20_000_000;

/** Raised when an older copy could not be read any more without a change. Then the older one is turned into the newer one here, and its test file stays. */
const VERSION = 1;

export const copyText = (work: Work, notes: Notes): string => JSON.stringify({ app: "pinquote", kind: "report", version: VERSION, work, notes });

export type Opened = { work: Work; notes: Notes } | "not_copy" | "newer" | "damaged";

const head = z.object({ app: z.literal("pinquote"), kind: z.literal("report"), version: z.number().int().positive(), work: z.unknown(), notes: z.unknown() });

const KEY = /^c\d{1,15}$/;
// A year typed with five digits is wrong, but it is the person's own: the copy opens with it.
const DATE = /^\d{4,6}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

// What a file may ask of the browser before its page stands still. Far above what 60 real conversations need.
const MAX_CUT = 2_000_000;
const MAX_SEARCHED = 10_000_000;
/** So many tickets that did not fit are believed. */
const MAX_LEFT = 100_000;

const isCount = (n: number) => Number.isInteger(n) && n >= 0 && n <= 1_000_000;

/** What can be worked out from the turns is worked out again. Null: it can't be a conversation of ours. */
function checkedDraft(draft: Draft): Draft | null {
  if (draft.date && !DATE.test(draft.date)) return null;
  const speakers = [...new Set(draft.turns.map((turn) => turn.speaker))];
  const known = (names: readonly string[]) => [...new Set(names)].filter((name) => draft.turns.length > 0 && speakers.includes(name));
  const least = messagesIn(draft.format, draft.turns);
  // An email that only repeats an older one is a message without a turn: only the file's own count knows of it.
  const messages = draft.format === "email" && isCount(draft.messages) ? Math.max(least, draft.messages) : least;
  return { ...draft, speakers, ours: known(draft.ours), check: known(draft.check), messages };
}

/** Where a chat grew must lie inside it, one place after the other. */
function canGrow(grown: NonNullable<Entry["grown"]>, turns: number): boolean {
  let last = -1;
  return grown.every(({ id, at, added }) => {
    if (!isCount(id) || !isCount(added)) return false;
    if (at === null) return true;
    const right = Number.isInteger(at) && at > last && at < turns;
    last = at;
    return right;
  });
}

function checkedEntries(entries: readonly Entry[]): Entry[] | null {
  if (entries.length > MAX_FILES || new Set(entries.map((entry) => entry.key)).size < entries.length || !entries.every((entry) => KEY.test(entry.key))) return null;
  // A question is about a conversation that is there and has no question of its own.
  const there = new Set(entries.filter((entry) => entry.draft && !entry.bad && !entry.same).map((entry) => entry.key));
  let cut = 0;
  const checked: Entry[] = [];
  for (const { same, chat, grown, ...entry } of entries) {
    if (!entry.draft || entry.bad) {
      checked.push({ ...entry, draft: null, bad: entry.bad ?? "unreadable" });
      continue;
    }
    const draft = checkedDraft(entry.draft);
    if (!draft || (grown && !canGrow(grown, draft.turns.length))) return null;
    cut += (grown?.length ?? 0) * draft.turns.length;
    checked.push({ ...entry, draft, ...(same && there.has(same) ? { same } : { ...(chat ? { chat } : {}), ...(grown?.length ? { grown } : {}) }) });
  }
  return cut > MAX_CUT ? null : checked;
}

/** How many characters stand in the lines that the quotes name: each is searched. */
function searched(moments: readonly Moment[], sizes: ReadonlyMap<string, number>): number {
  return moments.reduce((sum, m) => sum + m.quote.length + [...new Set(m.lines)].reduce((all, line) => all + (sizes.get(line) ?? 0), 0), 0);
}

/** What a file holds that somebody opens, or why it can't be used. */
export function openCopy(text: string): Opened {
  let said: z.infer<typeof head>;
  try {
    said = head.parse(JSON.parse(text));
  } catch {
    // Cut off in the middle it still begins as ours does.
    return /^\s*\{\s*"app"\s*:\s*"pinquote"/.test(text) ? "damaged" : "not_copy";
  }
  if (said.version > VERSION) return "newer";
  try {
    return checkedCopy(said.work, said.notes) ?? "damaged";
  } catch {
    // Such as lists inside lists, a hundred thousand deep.
    return "damaged";
  }
}

function checkedCopy(saidWork: unknown, saidNotes: unknown): { work: Work; notes: Notes } | null {
  const work = parseWork(JSON.stringify(saidWork) ?? "");
  const notes = parseNotes(JSON.stringify(saidNotes) ?? "");
  const entries = work && checkedEntries(work.entries);
  if (!work || !notes || !entries || !notes.fixed.every((mark) => DATE.test(mark.date))) return null;

  // A reading belongs to a conversation, or to a part of one. The older ones are looked at when they count again (studyOf).
  const owner = new Map(entries.flatMap((entry) => (entry.draft ? piecesOf(entry).map((piece) => [piece.key, entry] as const) : [])));
  const own = <T,>(reads: Record<string, T>) => Object.entries(reads).filter(([key]) => owner.has(key));
  const now = own(work.read);
  const older = own(work.kept?.read ?? {});
  const all = [...now, ...older.map(([key, { read }]) => [key, read] as const)];
  if (all.some(([, { moments, dropped }]) => !isCount(dropped) || moments.length > MAX_MOMENTS)) return null;
  const spoken = new Map(entries.flatMap((entry) => (entry.draft ? [[entry.key, conversationIn(entry)] as const] : [])));
  const sizes = new Map([...spoken].map(([key, { lines }]) => [key, new Map(lines.map((line) => [line.id, line.text.length]))]));
  if (all.reduce((sum, [key, { moments }]) => sum + searched(moments, sizes.get(owner.get(key)!.key)!), 0) > MAX_SEARCHED) return null;

  const taken = new Set<string>();
  const read = Object.fromEntries(now.map(([key, { moments, dropped }]) => {
    const kept = trueMoments(moments, spoken.get(owner.get(key)!.key)!, taken);
    return [key, { moments: kept, dropped: dropped + moments.length - kept.length }];
  }));
  if (taken.size > MAX_MOMENTS) return null;
  const opened: Work = {
    description: work.description,
    people: work.people,
    entries,
    read,
    // What did not fit stays said (PQ-90): without it a copy's report would look like the whole.
    ...(work.leftOut && isCount(work.leftOut) ? { leftOut: work.leftOut } : {}),
    ...(work.unused && isCount(work.unused) ? { unused: work.unused } : {}),
    ...(work.left && Object.keys(work.left).length <= MAX_LEFT && Object.values(work.left).every((day) => day === "" || DATE.test(day)) ? { left: work.left } : {}),
    failed: [...new Set(work.failed)].filter((key) => owner.has(key) && !(key in read)),
    groups: work.groups && now.length > 0 ? trueGroups(work.groups, taken, businessFor({ ...work, entries })) : null,
    ...(work.kept ? { kept: { read: Object.fromEntries(older), groups: work.kept.groups } } : {}),
  };
  // What the page does first, tried here: a file that breaks it is never kept.
  modelOf(studyOf(opened));
  entries.forEach((entry) => {
    needsOf(entry);
    maybeAdded(entries, entry);
    lastGrowth(entries, entry);
    partOf(entries, entry);
  });
  return { work: opened, notes };
}
