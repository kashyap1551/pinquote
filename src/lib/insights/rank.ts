import type { Customer, Kind, Severity } from "./types";

// Counting and ranking. Pure code: the AI never counts (CLAUDE.md, rule 7).
// score = distinct customers × mean severity weight. Praise is counted apart and never ranked as a problem.

export const WEIGHTS: Record<Severity, number> = { blocker: 3, major: 2, minor: 1 };
/** A problem with no severity weighs as a minor one, so that without severity the score is the count of customers. */
export const NO_SEVERITY_WEIGHT = 1;

export type RankedFinding = { id: string; customerId: string; kind: Kind; severity: Severity | null };

export type Theme = { name: string; findingIds: readonly string[] };

export type ProblemTheme = { name: string; customers: number; findings: number; meanWeight: number; score: number; findingIds: string[]; customerIds: string[] };

export type PraiseTheme = { name: string; customers: number; findings: number; findingIds: string[]; customerIds: string[] };

export type Ranking = { problems: ProblemTheme[]; praise: PraiseTheme[] };

/** For each tag, the values wanted: a customer passes when, for every tag named, theirs is one of the values. */
export type Filter = Record<string, readonly string[]>;

export function matches(customer: Customer, filter: Filter): boolean {
  return Object.entries(filter).every(([tag, wanted]) => {
    if (wanted.length === 0) return true;
    const value = customer.tags[tag]?.trim().toLowerCase();
    return value !== undefined && wanted.some((w) => w.trim().toLowerCase() === value);
  });
}

const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, "en", { numeric: true });

export function rankThemes(themes: readonly Theme[], findings: readonly RankedFinding[], customers: readonly Customer[], filter: Filter = {}): Ranking {
  const passing = new Set(customers.filter((c) => matches(c, filter)).map((c) => c.id));
  const byId = new Map(findings.filter((f) => passing.has(f.customerId)).map((f) => [f.id, f]));
  const problems: ProblemTheme[] = [];
  const praise: PraiseTheme[] = [];

  for (const theme of themes) {
    // A finding named twice in a theme is counted once.
    const own = [...new Set(theme.findingIds)].flatMap((id) => byId.get(id) ?? []);
    const count = (list: RankedFinding[]) => {
      const customerIds = [...new Set(list.map((f) => f.customerId))];
      return { name: theme.name, customers: customerIds.length, findings: list.length, findingIds: list.map((f) => f.id), customerIds };
    };
    const bad = own.filter((f) => f.kind !== "praise");
    const good = own.filter((f) => f.kind === "praise");
    if (bad.length > 0) {
      const counted = count(bad);
      const weight = bad.reduce((sum, f) => sum + (f.severity ? WEIGHTS[f.severity] : NO_SEVERITY_WEIGHT), 0);
      // Multiplied before dividing, so that whole results stay whole.
      problems.push({ ...counted, meanWeight: weight / bad.length, score: (counted.customers * weight) / bad.length });
    }
    if (good.length > 0) praise.push(count(good));
  }

  problems.sort((a, b) => b.score - a.score || b.customers - a.customers || b.findings - a.findings || byName(a, b));
  praise.sort((a, b) => b.customers - a.customers || b.findings - a.findings || byName(a, b));
  return { problems, praise };
}
