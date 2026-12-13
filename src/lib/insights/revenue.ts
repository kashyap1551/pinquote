import type { ProblemTheme } from "./rank";
import type { Customer } from "./types";

// Revenue at stake and RICE (PQ-27). Pure code, no AI: every figure is a sum or a count of what the user's table and the checked findings hold.

export const MAX_TABLE_CHARACTERS = 20_000;
/** A larger yearly value is a typing slip, and sums of such values would lose their cents. */
const MAX_VALUE = 1e12;

export type Row = { name: string; plan: string; value: number };
export type RowProblem = { line: number; reason: "no_name" | "bad_value" | "repeated" };
export type Table = { rows: Row[]; problems: RowProblem[] };

/** "1200", "1,200", "1200.50" and "$1,200". A comma only groups thousands, so "1.200" and "1200,50" are refused rather than guessed at. */
const AMOUNT = /^(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{1,2})?$/;

function amount(text: string): number | null {
  const plain = text.replace(/["\s$€£₹¥]/g, "");
  if (!AMOUNT.test(plain)) return null;
  const value = Number(plain.replace(/,/g, ""));
  return value <= MAX_VALUE ? value : null;
}

const cell = (text: string) => text.trim().replace(/^"(.*)"$/, "$1").trim();
export const nameKey = (name: string): string => name.normalize("NFKC").trim().toLowerCase();

/**
 * One customer on each line: name, plan, yearly value, split by tabs (as a spreadsheet pastes), semicolons or commas. A first line that
 * names the columns is skipped. A line with no value yet gives no row and no complaint: the customer is then listed as having no value.
 */
export function parseTable(text: string): Table {
  const rows: Row[] = [];
  const problems: RowProblem[] = [];
  const seen = new Set<string>();
  let first = true;
  text.split(/\r?\n/).forEach((line, i) => {
    if (!line.trim()) return;
    const separator = line.includes("\t") ? "\t" : line.includes(";") ? ";" : ",";
    const [rawName, rawPlan = "", ...rest] = line.split(separator);
    // Split by commas, "1,200" arrives in two pieces: put back together, it is read as written.
    const written = cell(rest.join(separator === "," ? "," : "")).replace(/,\s*$/, "");
    const name = cell(rawName);
    const value = amount(written);
    const header = first && value === null && /^(customer|name|account|company)\b/i.test(name);
    first = false;
    if (header || written === "") return;
    if (!name) problems.push({ line: i + 1, reason: "no_name" });
    else if (value === null) problems.push({ line: i + 1, reason: "bad_value" });
    else if (seen.has(nameKey(name))) problems.push({ line: i + 1, reason: "repeated" });
    else {
      seen.add(nameKey(name));
      rows.push({ name, plan: cell(rawPlan), value });
    }
  });
  return { rows, problems };
}

export type Stake = {
  total: number;
  /** The customers added up, the largest value first: the total can be checked by hand against the table. */
  parts: { name: string; value: number }[];
  /** Customers who raised the theme and have no value in the table. */
  missing: string[];
};

/** The yearly value of the customers who raised a theme, each counted once however often they raised it. */
export function stake(customerIds: readonly string[], customers: readonly Customer[], rows: readonly Row[]): Stake {
  const values = new Map(rows.map((row) => [nameKey(row.name), row.value]));
  const parts: Stake["parts"] = [];
  const missing: string[] = [];
  for (const id of new Set(customerIds)) {
    const { name } = customers.find((c) => c.id === id)!;
    const value = values.get(nameKey(name));
    if (value === undefined) missing.push(name);
    else parts.push({ name, value });
  }
  parts.sort((a, b) => b.value - a.value || a.name.localeCompare(b.name, "en"));
  // Added in cents, so that 0.1 and 0.2 make 0.3.
  return { total: parts.reduce((sum, part) => sum + Math.round(part.value * 100), 0) / 100, parts, missing };
}

/** Names in the table that no call has: probably a spelling that does not match. */
export function unmatchedRows(customers: readonly Customer[], rows: readonly Row[]): string[] {
  const known = new Set(customers.map((c) => nameKey(c.name)));
  return rows.filter((row) => !known.has(nameKey(row.name))).map((row) => row.name);
}

/** What the user typed as effort, or null when it is not a number above zero. */
export function effortOf(text: string | undefined): number | null {
  const value = Number(text?.trim() || NaN);
  return Number.isFinite(value) && value > 0 ? value : null;
}

/**
 * Reach × Impact × Confidence ÷ Effort. Reach: the distinct customers. Impact: the theme's average severity weight. Confidence: its
 * findings, each with a checked quote. Effort: the user's number; with none there is no score.
 */
export function rice(theme: Pick<ProblemTheme, "customers" | "meanWeight" | "findings">, effort: number | null): number | null {
  return effort === null ? null : (theme.customers * theme.meanWeight * theme.findings) / effort;
}
