// A transcript made from audio, in units: one sentence each, with who said it once that is known. Code, not AI: the AI marks speakers
// and never rewrites a word of what the transcription heard.

import type { Role } from "../transcript/parse";

export type Unit = { text: string; role?: Role };
export type Marked = Required<Unit>;

/** The stretches a transcription gives back, cut into sentences, so that a stretch holding a question and its answer can be told apart. */
export function sentences(stretches: readonly string[]): string[] {
  const cut = new Intl.Segmenter("en", { granularity: "sentence" });
  return stretches.flatMap((stretch) => [...cut.segment(stretch.replace(/\s+/g, " "))].map(({ segment }) => segment.trim())).filter(Boolean);
}

/** Turn starts ("sentence 4 on is the customer") as a role for every sentence. A sentence before the first start gets the first start's role. */
export function markTurns(texts: readonly string[], starts: readonly { from: number; speaker: Role }[]): Marked[] | null {
  const sorted = starts.filter((s) => Number.isInteger(s.from) && s.from >= 1 && s.from <= texts.length).sort((a, b) => a.from - b.from);
  if (sorted.length === 0) return null;
  let next = 0;
  let role = sorted[0].speaker;
  return texts.map((text, i) => {
    while (next < sorted.length && sorted[next].from <= i + 1) role = sorted[next++].speaker;
    return { text, role };
  });
}

/** The units as the transcript the pipeline reads: "Name: words", one line for each stretch of one speaker. */
export function transcriptText(units: readonly Marked[], names: Record<Role, string>): string {
  const turns: Marked[] = [];
  for (const unit of units) {
    const last = turns.at(-1);
    if (last?.role === unit.role) last.text += ` ${unit.text}`;
    else turns.push({ ...unit });
  }
  return turns.map((turn) => `${names[turn.role]}: ${turn.text}`).join("\n");
}

export const swapRoles = (units: readonly Marked[]): Marked[] => units.map(({ text, role }) => ({ text, role: role === "customer" ? "interviewer" : "customer" }));
