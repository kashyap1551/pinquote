import { z } from "zod";
import type { Scope } from "../feedback/store";
import { browserStore } from "../lib/browserStore";

// The visitor's revenue table and effort numbers (PQ-27). Kept in this browser, never sent anywhere. The demo's and the visitor's own are apart.

const typedSchema = z.object({ table: z.string(), effort: z.record(z.string(), z.string()) });
const savedSchema = z.object({ demo: typedSchema.optional(), live: typedSchema.optional() });

/** `effort`: by theme name, as typed. */
export type Typed = z.infer<typeof typedSchema>;

export const REVENUE_KEY = "pinquote-revenue";

const store = browserStore(REVENUE_KEY);
export const { subscribe: subscribeRevenue, read: readRevenue } = store;
/** Both tables: live mode's "Delete everything". */
export const deleteRevenue = store.remove;

/** What is saved, or null when it cannot be read: then nothing is written over it. */
export function parseRevenue(text: string | null): z.infer<typeof savedSchema> | null {
  if (text === null) return {};
  try {
    return savedSchema.parse(JSON.parse(text));
  } catch {
    return null;
  }
}

/** False: the browser would not keep it, or what is already there cannot be read. */
export function saveTyped(scope: Scope, typed: Typed): boolean {
  const saved = parseRevenue(store.read());
  return saved ? store.save({ ...saved, [scope]: typed }) : false;
}

/** One page's table, taken back to how it started. False: it could not be removed. */
export function resetTyped(scope: Scope): boolean {
  const saved = parseRevenue(store.read());
  if (!saved) return store.remove();
  const others = { ...saved };
  delete others[scope];
  return Object.keys(others).length > 0 ? store.save(others) : store.remove();
}
