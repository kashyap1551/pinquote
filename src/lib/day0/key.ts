import { readFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { KINDS, SEVERITIES } from "../insights/types";

// The reviewer's key for the invented calls (fixtures/day0/key.json). It is read only to score answers, and is never sent to a model.

const placed = { call: z.string(), lines: z.array(z.string()).min(1), what: z.string() };

export const keySchema = z.object({
  note: z.string(),
  themes: z.array(z.object({ id: z.string(), name: z.string() })),
  calls: z.array(
    z.object({
      id: z.string(),
      file: z.string(),
      customer: z.string(),
      /** True for the calls written after run 1, which the bars are also read on alone. */
      held_out: z.boolean().default(false),
      tags: z.record(z.string(), z.string()),
      planted: z.array(z.object({ theme: z.string(), kind: z.enum(KINDS), severity: z.enum(SEVERITIES).nullable(), lines: z.array(z.string()).min(1).max(3) })),
    }),
  ),
  suggestions: z.array(z.object(placed)),
  traps: z.array(z.object(placed)),
});

export type Key = z.infer<typeof keySchema>;

export const FIXTURES = "fixtures/day0";

export type CallFile = { id: string; customer: string; tags: Record<string, string>; text: string };

/** The key and its calls, from the folder given. */
export function readFixtures(dir: string = FIXTURES, keyFile = "key.json"): { key: Key; calls: CallFile[] } {
  // The ignore marks: the demo page reads these while it is built and never afterwards, so the build need not carry the project's files along.
  const key = keySchema.parse(JSON.parse(readFileSync(join(/*turbopackIgnore: true*/ dir, keyFile), "utf8")));
  const calls = key.calls.map((c) => ({ id: c.id, customer: c.customer, tags: c.tags, text: readFileSync(join(/*turbopackIgnore: true*/ dir, c.file), "utf8") }));
  return { key, calls };
}

/** Set B: held-out calls with their own key, scored apart (docs/rounds/PQ-05b.md). */
export const readSetB = () => readFixtures(join(FIXTURES, "set-b"), "key-b.json");
