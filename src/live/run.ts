import { AT_ONCE, GROUP_PATH, READ_PATH } from "../lib/business/limits";
import { WORK } from "../app/wording";
import { ask, groupBody, hasProblems, piecesOf, readBody, takeGroups, takeMoments, waitingOf, type Piece, type Work } from "./business";

// The reading of the visitor's conversations (PQ-60): one request each, so that a failure loses one conversation and not the run. What is
// read is saved at once, so that a page loaded again goes on from there.

/** Where the run is. `seconds`: how long one conversation took so far, or 0 before the first. */
export type Progress = { done: number; all: number; seconds: number; grouping: boolean };
export type Ended = { kind: "report" } | { kind: "failed" } | { kind: "stopped"; message: string } | { kind: "asked" } | { kind: "unreachable" } | /** Something was added, corrected or deleted in another tab meanwhile. */ { kind: "changed" };

const pieceIn = (work: Work, key: string): Piece | undefined => work.entries.flatMap(piecesOf).find((piece) => piece.key === key);

/** What one conversation takes, before any was read: measured in the final runs of PQ-59, at 12 side by side. */
export const FIRST_GUESS_SECONDS = 9;
export const minutesLeft = (left: number, seconds: number): number => Math.ceil(((left / AT_ONCE) * (seconds || FIRST_GUESS_SECONDS)) / 60);

/** The kinds of refusal that every next request would get too. */
const STOPS = new Set([401, 429, 503]);

type Deps = { read: () => Work; change: (change: (work: Work) => Work) => boolean; code: string; say: (progress: Progress) => void; signal: AbortSignal; send?: typeof ask; now?: () => number };

export async function runWork({ read, change, code, say, signal, send = ask, now = Date.now }: Deps, alsoWithout = false): Promise<Ended> {
  const retry = new Set(read().failed);
  // "Make the report without them": what failed is left as it is.
  const queue = waitingOf(read()).filter((entry) => !alsoWithout || !retry.has(entry.key));
  const all = queue.length;
  let done = 0;
  let spent = 0;
  let ended: Ended | null = null;
  const progress = (grouping = false) => say({ done, all, seconds: done > 0 ? spent / done : 0, grouping });
  progress();

  async function worker() {
    for (let entry = queue.shift(); entry && !ended && !signal.aborted; entry = queue.shift()) {
      const { key } = entry;
      // Taken out or deleted meanwhile: it is not sent.
      const current = pieceIn(read(), key);
      if (!current?.draft) continue;
      const sent = readBody(read(), current);
      const started = now();
      let result;
      try {
        result = await send(READ_PATH, sent, code);
      } catch {
        // No answer at all: the next would get none either. This one stays to be read.
        ended ??= { kind: "unreachable" };
        return;
      }
      if ("status" in result && STOPS.has(result.status)) {
        ended ??= { kind: "stopped", message: result.message };
        return;
      }
      const answer = "answer" in result ? result.answer : null;
      change((work) => {
        const now = pieceIn(work, key);
        // Removed or corrected in another tab meanwhile, or the description was: this answer is for words that are no longer there.
        if (!now?.draft || readBody(work, now) !== sent) return work;
        const failed = work.failed.filter((other) => other !== key);
        try {
          return { ...work, failed, read: { ...work.read, [key]: takeMoments(work, now, answer) }, groups: null };
        } catch {
          return { ...work, failed: [...failed, key] };
        }
      });
      done++;
      spent += (now() - started) / 1000;
      progress();
    }
  }
  await Promise.all(Array.from({ length: AT_ONCE }, worker));
  if (ended) return ended;
  if (signal.aborted) return { kind: "asked" };
  const failed = new Set(read().failed);
  if (read().entries.length === 0 || waitingOf(read()).some((entry) => !failed.has(entry.key))) return { kind: "changed" };
  if (failed.size > 0 && !alsoWithout) return { kind: "failed" };
  if (Object.keys(read().read).length === 0) return { kind: "failed" };

  if (!hasProblems(read())) {
    change((work) => ({ ...work, groups: [] }));
    return { kind: "report" };
  }
  progress(true);
  const body = groupBody(read());
  let result;
  try {
    result = await send(GROUP_PATH, body, code);
  } catch {
    return { kind: "unreachable" };
  }
  if ("status" in result) return { kind: "stopped", message: result.message };
  const { answer } = result;
  try {
    if (groupBody(read()) !== body) return { kind: "changed" };
    change((work) => ({ ...work, groups: takeGroups(work, answer) }));
    return { kind: "report" };
  } catch {
    // An answer that is not ours.
    return { kind: "stopped", message: WORK.noAnswer };
  }
}
