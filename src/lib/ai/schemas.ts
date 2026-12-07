import { z } from "zod";
import { KINDS, SEVERITIES } from "../insights/types";

// What the model must send back. The shape only: whether a quote is real is the quote check's business, and every count is code's.

export const findingSchema = z
  .object({
    kind: z.enum(KINDS),
    summary: z.string().trim().min(1),
    quote: z.string().min(1),
    lines: z.array(z.union([z.string(), z.number()]).transform(String)).min(1),
    severity: z.enum(SEVERITIES).nullish(),
  })
  // Praise has no severity, whatever was sent.
  .transform((f) => ({ ...f, severity: f.kind === "praise" ? null : (f.severity ?? null) }));

export const extractionSchema = z.object({ findings: z.array(findingSchema) });

export type Finding = z.infer<typeof findingSchema>;

export const groupingSchema = z.object({
  themes: z.array(z.object({ name: z.string().trim().min(1), finding_ids: z.array(z.string()) })),
});

export type Grouping = z.infer<typeof groupingSchema>;

export type CleanedGrouping = {
  themes: { name: string; findingIds: string[] }[];
  /** Ids put in a second theme (the first one holds), ids that do not exist, and findings put in no theme. */
  repeated: string[];
  unknown: string[];
  missing: string[];
};

/** Holds the grouping to "each finding in exactly one theme", in code, and says where the model broke it. */
export function cleanGrouping(grouping: Grouping, ids: readonly string[]): CleanedGrouping {
  const known = new Set(ids);
  const seen = new Set<string>();
  const repeated: string[] = [];
  const unknown: string[] = [];
  const themes = grouping.themes.map((theme) => ({
    name: theme.name,
    findingIds: theme.finding_ids.filter((id) => {
      if (!known.has(id)) unknown.push(id);
      else if (seen.has(id)) repeated.push(id);
      else {
        seen.add(id);
        return true;
      }
      return false;
    }),
  }));
  return { themes: themes.filter((t) => t.findingIds.length > 0), repeated, unknown, missing: ids.filter((id) => !seen.has(id)) };
}
