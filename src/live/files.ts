import { decodeText, MAX_FILES, readDraft } from "../lib/business/conversation";
import { OUR_RECORDING } from "../app/wording";
import { transcriptText, type Marked } from "../lib/audio/units";
import type { Member } from "../lib/business/team";
import { MAX_CHARACTERS } from "../lib/transcript/gate";
import { choose, type Entry } from "./business";

// Files become entries (PQ-60). One that cannot be read says why and stops no other.

/** No more of a file is read than is needed to refuse it: times and headings take room beside the words. */
export const MAX_BYTES = MAX_CHARACTERS * 8;

type Source = Pick<File, "name" | "size" | "arrayBuffer">;

export async function addFiles(entries: readonly Entry[], files: readonly Source[], team: readonly Member[]): Promise<{ entries: Entry[]; leftOut: number }> {
  const room = Math.max(0, MAX_FILES - entries.length);
  let next = Math.max(0, ...entries.map((entry) => Number(entry.key.slice(1)))) + 1;
  const added = [...entries];
  const wordsOf = (entry: Entry) => JSON.stringify(entry.draft?.turns);
  const known = new Set(entries.filter((entry) => entry.draft).map(wordsOf));
  for (const file of files.slice(0, room)) {
    const entry: Entry = { key: `c${next++}`, file: file.name, draft: null, bad: null, checked: false };
    try {
      const read = file.size > MAX_BYTES ? "too_big" : decodeText(new Uint8Array(await file.arrayBuffer()));
      if (typeof read === "string") entry.bad = read;
      else {
        entry.draft = readDraft(file.name, read.text, team);
        entry.file = entry.draft.file;
        if (entry.draft.turns.length > 0 && known.has(wordsOf(entry))) Object.assign(entry, { draft: null, bad: "twice" });
        else known.add(wordsOf(entry));
      }
    } catch {
      entry.bad = "unreadable";
    }
    added.push(entry);
  }
  return { entries: added, leftOut: files.length - Math.min(files.length, room) };
}

/** The words of a recording as a text file: one that is added like any other. */
export const recordingText = (units: readonly Marked[]): string => transcriptText(units, OUR_RECORDING.roles);

/** A recording that was written down and checked: from here on it is a text like the others, with the recording's own name. */
export async function addRecording(entries: readonly Entry[], units: readonly Marked[], fileName: string, team: readonly Member[]): Promise<{ entries: Entry[]; leftOut: number }> {
  const added = await addFiles(entries, [new File([recordingText(units)], fileName)], team);
  return { ...added, entries: added.entries.map((entry, i) => (i < entries.length || !entry.draft ? entry : choose(entry, [OUR_RECORDING.roles.interviewer], team))) };
}
