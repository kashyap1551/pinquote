import { readFileSync } from "node:fs";
import { z } from "zod";
import type { Marked } from "../audio/units";
import { findQuote } from "../evidence/verify";
import { words } from "./audioEval";

// PQ-42: the hard recordings' answer key (fixtures/audio-hard/key.json) and what is counted against it. Two scripts, six conditions. The bars
// are those of docs/rounds/PQ-42.md.

const keySchema = z.object({
  note: z.string(),
  scripts: z.array(z.object({ id: z.string(), title: z.string(), turns: z.array(z.object({ role: z.enum(["customer", "interviewer"]), text: z.string() })), keyQuotes: z.array(z.string()) })),
});
export type HardKey = z.infer<typeof keySchema>;

export const HARD_DIR = "recordings/hard";
export const readHardKey = (): HardKey => keySchema.parse(JSON.parse(readFileSync("fixtures/audio-hard/key.json", "utf8")));

/** How a recording is made hard, and what the run asks of it: the share of speakers right and of key quotes found. */
export const CONDITIONS = [
  { id: "clean-us", label: "clear, American voices", speakers: 0.9, quotes: 0.9 },
  { id: "clean-uk", label: "clear, British voices", speakers: 0.9, quotes: 0.9 },
  { id: "cafe", label: "a cafe: the murmur of a room, 8 dB under the voices", speakers: 0.8, quotes: 0.7 },
  { id: "phone", label: "a phone line: narrow band, hiss, soft limit", speakers: 0.8, quotes: 0.7 },
  { id: "crosstalk", label: "crosstalk: the interviewer starts 1.2 seconds before the customer is done, every second turn", speakers: 0.7, quotes: 0.6 },
  { id: "quiet", label: "a quiet customer: 18 dB under the interviewer, with room noise", speakers: 0.8, quotes: 0.7 },
] as const;
export type ConditionId = (typeof CONDITIONS)[number]["id"];

/** What all 12 recordings must reach together, by words (speakers) and by key quotes. */
export const ALL_BARS = { speakers: 0.85, quotes: 0.75 } as const;

const key = readHardKey();
export const HARD_IDS: string[] = key.scripts.flatMap((s) => CONDITIONS.map((c) => `${s.id}-${c.id}`));

/** The script and the condition a recording id names ("S2-cafe"). */
export function partsOf(id: string): { script: HardKey["scripts"][number]; condition: (typeof CONDITIONS)[number] } {
  const script = key.scripts.find((s) => id.startsWith(`${s.id}-`));
  const condition = CONDITIONS.find((c) => script && id === `${script.id}-${c.id}`);
  if (!script || !condition) throw new Error(`There is no hard recording ${id}.`);
  return { script, condition };
}

/** A recording's turns, as they are read out: who and what. */
export const hardTurns = (id: string) => partsOf(id).script.turns.map(({ role, text }) => ({ speaker: role, text, role }));
export const hardQuotes = (id: string) => partsOf(id).script.keyQuotes;

/**
 * How many of the key quotes the product would find: in the transcript it reads, which holds the customer's lines only (the interviewer's
 * words are never findings), made from the heard words and who they were given to. Capitals and punctuation are set aside on both sides,
 * since a transcriber punctuates in its own way and the quote the AI later copies is the transcript's; the words must stand in a row, whole
 * (the product's own check, `findQuote`, is run on the words).
 */
export function quotesFound(units: readonly Marked[], quotes: readonly string[]): { found: number; total: number } {
  const customer = words(units.filter((u) => u.role === "customer").map((u) => u.text).join(" ")).join(" ");
  return { found: quotes.filter((quote) => findQuote(customer, words(quote).join(" ")) !== null).length, total: quotes.length };
}
