import { matches, rankThemes, type Filter, type PraiseTheme, type ProblemTheme, type Theme } from "../lib/insights/rank";
import type { ShownSummary } from "../lib/insights/summary";
import type { Customer, Kind, Severity } from "../lib/insights/types";
import type { Line } from "../lib/transcript/parse";

// What the demo page shows for a given filter. Pure code that also runs in the browser: every count and score is made here or in rank.ts, none is saved.

export type DemoFinding = { id: string; customerId: string; kind: Kind; severity: Severity | null; summary: ShownSummary; quote: string; lines: string[] };

export type DemoModel = {
  /** One for each call; the tags are plan and country only. */
  customers: Customer[];
  /** Country code to country name. */
  countries: Record<string, string>;
  /** Only the findings whose quote the code found. */
  findings: DemoFinding[];
  themes: Theme[];
  /** Ids of findings the model's grouping put in no theme. */
  ungrouped: string[];
  /** The numbered lines of each call, by customer id. */
  calls: Record<string, Line[]>;
  /** Live results say what they are and carry their label; the demo has neither and says DEMO.note. */
  note?: string;
  label?: string;
  /** Live results: findings left out because their quote was not found. */
  leftOut?: number;
};

export type Mix = Record<Severity | "none", number>;

/** `key`: the theme's place in the model's list, so that two themes with one name stay two. */
export type ProblemView = ProblemTheme & { key: number; items: DemoFinding[]; mix: Mix };
export type PraiseView = PraiseTheme & { key: number; items: DemoFinding[] };

export type DemoView = { calls: number; problems: ProblemView[]; praise: PraiseView[]; ungrouped: DemoFinding[] };

/**
 * What each theme is called in the address, in the model's own order. `numbered`, for live results: their themes are named from the visitor's
 * calls, and an address can end up in the host's records, so it holds a number and no words.
 */
export function themeSlugs(themes: readonly Theme[], numbered = false): string[] {
  const taken = new Set<string>();
  return themes.map((theme, i) => {
    const words = theme.name.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
    let slug = (!numbered && words) || String(i + 1);
    while (taken.has(slug)) slug = `${slug}-${i + 1}`;
    taken.add(slug);
    return slug;
  });
}

/** Every quote the view shows: each finding is in one problem theme, in one praise theme, or in none. */
export const quoteCount = (view: DemoView): number => [...view.problems, ...view.praise].reduce((sum, theme) => sum + theme.items.length, view.ungrouped.length);

/** A theme's customers by plan, the larger share first. */
export function planSplit(model: DemoModel, theme: ProblemTheme): { plan: string; customers: number }[] {
  const planOf = new Map(model.customers.map((c) => [c.id, c.tags.plan]));
  return [...new Set(planOf.values())]
    .map((plan) => ({ plan, customers: theme.customerIds.filter((id) => planOf.get(id) === plan).length }))
    .filter((share) => share.customers > 0)
    .sort((a, b) => b.customers - a.customers || a.plan.localeCompare(b.plan, "en"));
}

export function viewDemo(model: DemoModel, filter: Filter = {}): DemoView {
  const ranking = rankThemes(model.themes, model.findings, model.customers, filter);
  const byId = new Map(model.findings.map((f) => [f.id, f]));
  const themeOf = new Map(model.themes.flatMap((theme, key) => theme.findingIds.map((id) => [id, key] as const)));
  const shown = <T extends PraiseTheme>(theme: T) => ({ ...theme, key: themeOf.get(theme.findingIds[0])!, items: theme.findingIds.map((id) => byId.get(id)!) });
  // Every customer who passes the filter has one call.
  const passing = new Set(model.customers.filter((c) => matches(c, filter)).map((c) => c.id));
  return {
    calls: passing.size,
    problems: ranking.problems.map((theme) => {
      const view = shown(theme);
      const mix: Mix = { blocker: 0, major: 0, minor: 0, none: 0 };
      for (const finding of view.items) mix[finding.severity ?? "none"]++;
      return { ...view, mix };
    }),
    praise: ranking.praise.map(shown),
    ungrouped: model.ungrouped.map((id) => byId.get(id)!).filter((f) => passing.has(f.customerId)),
  };
}
