// How `npm run smoke:live` turns what the browser found into one verdict. Pure data in, a verdict and its reasons out.

export type Level = "blocker" | "fix" | "note";
export type Check = { project: string; id: string; ok: boolean; level: Level; detail: string };
export type Verdict = "SHIP" | "SHIP WITH FIXES" | "DO NOT SHIP";

/** A failed blocker (a page that does not load, a click that shows nothing) is DO NOT SHIP; a failed fix (a console error, an accessibility
 *  violation, a word that differs from the local build) is SHIP WITH FIXES; a note never changes the verdict. Nothing checked is DO NOT SHIP. */
export function verdictOf(checks: Check[]): { verdict: Verdict; reasons: string[] } {
  if (checks.length === 0) return { verdict: "DO NOT SHIP", reasons: ["no check ran"] };
  const failed = (level: Level) => checks.filter((c) => !c.ok && c.level === level).map((c) => `${c.project}: ${c.id}: ${c.detail}`);
  const blockers = failed("blocker");
  if (blockers.length > 0) return { verdict: "DO NOT SHIP", reasons: blockers };
  const fixes = failed("fix");
  if (fixes.length > 0) return { verdict: "SHIP WITH FIXES", reasons: fixes };
  return { verdict: "SHIP", reasons: [`${checks.filter((c) => c.level !== "note").length} checks passed`] };
}
