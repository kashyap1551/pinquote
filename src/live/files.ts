import { chooseDays, decodeText, joinChat, MAX_FILES, readDrafts, splitChat, type Draft, type Order } from "../lib/business/conversation";
import { OUR_RECORDING } from "../app/wording";
import { transcriptText, type Marked } from "../lib/audio/units";
import type { Member } from "../lib/business/team";
import { MAX_CHARACTERS } from "../lib/transcript/gate";
import { isZip, textsIn } from "./zip";
import { choose, type Entry } from "./business";

// Files become entries (PQ-60). One that cannot be read says why and stops no other.

/** No more of a file is read than is needed to refuse it: times and headings take room beside the words. */
export const MAX_BYTES = MAX_CHARACTERS * 8;

type Source = Pick<File, "name" | "size" | "arrayBuffer">;

/** Media in a chat's .zip can be large; only its text is unpacked. */
const MAX_ZIP_BYTES = 200_000_000;

/** A .zip as the text files in it, named after it when it holds one. What is no .zip, or can't be unpacked, stays as it is. */
async function unpacked(file: Source): Promise<Source[]> {
  if (!/\.zip$/i.test(file.name) || file.size > MAX_ZIP_BYTES) return [file];
  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const texts = isZip(bytes) ? await textsIn(bytes, MAX_BYTES) : [];
    if (texts.length === 0) return [file];
    return texts.map(({ name, bytes: text }) => ({
      name: texts.length === 1 ? `${file.name.replace(/\.zip$/i, "")}.${name.split(".").at(-1)}` : name,
      size: text?.length ?? MAX_BYTES + 1,
      arrayBuffer: async () => (text ?? new Uint8Array()).slice().buffer,
    }));
  } catch {
    return [file];
  }
}

export async function addFiles(entries: readonly Entry[], files: readonly Source[], team: readonly Member[]): Promise<{ entries: Entry[]; leftOut: number }> {
  let next = nextKey(entries);
  let leftOut = 0;
  const added = [...entries];
  const wordsOf = (entry: Entry) => JSON.stringify(entry.draft?.turns);
  const known = new Set(entries.filter((entry) => entry.draft).map(wordsOf));
  for (const file of (await Promise.all(files.map(unpacked))).flat()) {
    if (added.length >= MAX_FILES) {
      leftOut++;
      continue;
    }
    let found: Entry[] = [{ key: `c${next}`, file: file.name, draft: null, bad: null, checked: false }];
    const [entry] = found;
    try {
      const read = file.size > MAX_BYTES ? "too_big" : decodeText(new Uint8Array(await file.arrayBuffer()));
      if (typeof read === "string") entry.bad = read;
      else {
        const drafts = readDrafts(file.name, read.text, team);
        if (!drafts || drafts.length === 0) entry.bad = "table";
        else found = entriesOf(drafts, next);
        for (const one of found) {
          if (one.draft && one.draft.turns.length > 0 && known.has(wordsOf(one))) Object.assign(one, { draft: null, bad: "twice" });
          else if (one.draft) known.add(wordsOf(one));
        }
      }
    } catch {
      entry.bad = "unreadable";
    }
    const room = MAX_FILES - added.length;
    leftOut += Math.max(0, found.length - room);
    added.push(...found.slice(0, room));
    next += found.length;
  }
  return { entries: added, leftOut };
}

const nextKey = (entries: readonly Entry[]): number => Math.max(0, ...entries.map((entry) => Number(entry.key.slice(1)))) + 1;

/** One entry for each conversation of a file. The parts of a divided chat have the same file's name and are marked as belonging together. */
const entriesOf = (drafts: readonly Draft[], next: number): Entry[] =>
  drafts.map((draft, i) => ({ key: `c${next + i}`, file: draft.file, draft, bad: null, checked: false, ...(drafts.length > 1 && draft.file === drafts[0].file ? { chat: `c${next}` } : {}) }));

/** Which part of a divided chat an entry is, or null. */
export function partOf(entries: readonly Entry[], entry: Entry): { n: number; of: number } | null {
  const parts = entry.chat && entry.draft ? entries.filter((other) => other.chat === entry.chat && other.draft) : [];
  return parts.length > 1 ? { n: parts.indexOf(entry) + 1, of: parts.length } : null;
}

/** The person says how the days of a chat are written. Only now it can be divided. */
export function settleDays(entries: readonly Entry[], key: string, order: Order): Entry[] {
  return entries.flatMap((entry) => {
    if (entry.key !== key || !entry.draft) return [entry];
    const draft = chooseDays(entry.draft, order);
    const parts = splitChat(draft);
    if (parts.length === 1 || entries.length + parts.length - 1 > MAX_FILES) return [{ ...entry, draft }];
    return entriesOf(parts, nextKey(entries)).map((part) => ({ ...part, checked: entry.checked }));
  });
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
export async function addRecording(entries: readonly Entry[], units: readonly Marked[], fileName: string, team: readonly Member[]): Promise<{ entries: Entry[]; leftOut: number }> {
  const added = await addFiles(entries, [new File([recordingText(units)], fileName)], team);
  return { ...added, entries: added.entries.map((entry, i) => (i < entries.length || !entry.draft ? entry : choose(entry, [OUR_RECORDING.roles.interviewer], team))) };
}
