import { z } from "zod";
import { browserStore } from "../lib/browserStore";
import { KINDS, SEVERITIES } from "../lib/insights/types";

// "This is wrong" (PRD section 4): a visitor's marks on findings. Kept in this browser, exported by the visitor as a file, never sent anywhere.

export const REASONS = ["quote", "theme", "severity", "not_real"] as const;
export type Reason = (typeof REASONS)[number];

/** Whose findings: the demo's and the visitor's own have ids of their own. */
export type Scope = "demo" | "live";

const markSchema = z.object({
  scope: z.enum(["demo", "live"]),
  finding: z.string(),
  // "claim": a claim of a draft spec, whose words are in `claim`; the finding is the first one it cites.
  reason: z.enum([...REASONS, "claim"]),
  claim: z.string().optional(),
  note: z.string(),
  at: z.string(),
  // The finding as it was marked, so that the exported file can be read without the page.
  customer: z.string(),
  theme: z.string().nullable(),
  kind: z.enum(KINDS),
  severity: z.enum(SEVERITIES).nullable(),
  summary: z.string(),
  quote: z.string(),
  lines: z.array(z.string()),
});

export type Mark = z.infer<typeof markSchema>;

export const FEEDBACK_KEY = "pinquote-feedback";

const store = browserStore(FEEDBACK_KEY);
export const { subscribe: subscribeFeedback, read: readFeedback } = store;
/** Every mark, the demo's and the visitor's own: live mode's "Delete everything". */
export const deleteFeedback = store.remove;

/** The saved marks, or null when what is saved cannot be read. */
export function parseFeedback(text: string | null): Mark[] | null {
  if (text === null) return [];
  try {
    return z.array(markSchema).parse(JSON.parse(text));
  } catch {
    // Not what this version saves. The page says so, and nothing is written over it.
    return null;
  }
}

export type Saved = "saved" | "memory" | "unreadable";

function write(change: (marks: Mark[]) => Mark[]): Saved {
  const marks = parseFeedback(store.read());
  if (!marks) return "unreadable";
  return store.save(change(marks)) ? "saved" : "memory";
}

type Target = Pick<Mark, "scope" | "finding" | "claim">;

/** A claim is known by its words, since the quotes it stands on change with the filters; a finding by its id. */
const sameTarget = (a: Target, b: Target) => a.scope === b.scope && a.claim === b.claim && (a.claim !== undefined || a.finding === b.finding);

/** One mark for a finding or a claim: a new one takes the place of the old. */
export const saveMark = (mark: Mark): Saved => write((marks) => [...marks.filter((other) => !sameTarget(other, mark)), mark]);

export const removeMark = (scope: Scope, finding: string, claim?: string): Saved => write((marks) => marks.filter((other) => !sameTarget(other, { scope, finding, claim })));

/** The marks of one page's findings, which are the ones its card counts and exports. False: they could not be removed. */
export function deleteMarks(scope: Scope): boolean {
  const marks = parseFeedback(store.read());
  const others = marks?.filter((mark) => mark.scope !== scope) ?? [];
  // What cannot be read cannot be sorted by page: all of it goes.
  return others.length > 0 ? store.save(others) : store.remove();
}

/** The file the visitor saves. */
export const exportText = (marks: readonly Mark[], at: string): string => `${JSON.stringify({ product: "Pinquote", exported: at, marks }, null, 2)}\n`;
