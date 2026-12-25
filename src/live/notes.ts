import { z } from "zod";
import { browserStore } from "../lib/browserStore";
import type { FixMark } from "../lib/business/followup";

// What a reader writes on a report (PQ-60, PQ-62): "This is wrong" on a problem or a quote, and "We fixed this" with a date. Kept in this
// browser, put into the download, never sent anywhere. The example and the reader's own report are kept apart.

export const WRONG = ["not_real", "fix", "mixed", "other"] as const;
export const WRONG_QUOTE = ["quote", "speaker", "other"] as const;
export type WrongReason = (typeof WRONG)[number] | (typeof WRONG_QUOTE)[number];
export type Owner = "example" | "own";

/** `target`: a moment's id, or "problem:" and the first moment's id. `about`: its words, so that a mark can be read by itself. */
export type Wrong = { target: string; about: string; reason: WrongReason; note: string };
export type Notes = { wrong: Wrong[]; fixed: FixMark[] };

const notesSchema: z.ZodType<Notes> = z.object({
  wrong: z.array(z.object({ target: z.string(), about: z.string(), reason: z.enum([...WRONG, "quote", "speaker"]), note: z.string() })),
  fixed: z.array(z.object({ momentIds: z.array(z.string()), title: z.string(), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) })),
});

export const NO_NOTES: Notes = { wrong: [], fixed: [] };
export const NOTES_KEYS = { example: "pinquote-notes-example", own: "pinquote-notes-own" } as const;
export const notesStore = { example: browserStore(NOTES_KEYS.example), own: browserStore(NOTES_KEYS.own) } as const;

/** What is saved, or null when it cannot be read. */
export function parseNotes(text: string | null): Notes | null {
  if (text === null) return NO_NOTES;
  try {
    return notesSchema.parse(JSON.parse(text));
  } catch {
    // Not what this version saves. The page says so, and nothing is written over it.
    return null;
  }
}

/** Changes what is saved now, which another tab may have changed since. False: this browser would not save it. */
export function changeNotes(owner: Owner, change: (notes: Notes) => Notes): boolean {
  const notes = parseNotes(notesStore[owner].read());
  return notes !== null && notesStore[owner].save(change(notes));
}
