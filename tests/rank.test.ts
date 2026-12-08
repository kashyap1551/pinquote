import { describe, expect, it } from "vitest";
import { rankThemes, type RankedFinding } from "@/lib/insights/rank";
import type { Customer } from "@/lib/insights/types";

const customers: Customer[] = [
  { id: "A", name: "Ann", tags: { plan: "Pro", country: "IN" } },
  { id: "B", name: "Bo", tags: { plan: "Free", country: "US" } },
  { id: "C", name: "Cy", tags: { plan: "Pro", country: "US" } },
];

const finding = (id: string, customerId: string, kind: RankedFinding["kind"], severity: RankedFinding["severity"]): RankedFinding => ({ id, customerId, kind, severity });

const findings = [
  finding("f1", "A", "pain", "blocker"),
  finding("f2", "A", "pain", "minor"),
  finding("f3", "B", "pain", "major"),
  finding("f4", "B", "request", "major"),
  finding("f5", "C", "request", null),
  finding("f6", "C", "praise", null),
];

const themes = [
  { name: "Export", findingIds: ["f4", "f5"] },
  { name: "Sync", findingIds: ["f1", "f2", "f3", "f3", "missing"] },
  { name: "Speed", findingIds: ["f6"] },
];

describe("counting and ranking", () => {
  it("counts customers once, averages the weights and multiplies", () => {
    const { problems } = rankThemes(themes, findings, customers);
    // Sync: customers A and B; findings f1 (3), f2 (1), f3 (2): mean 2, score 4. Export: B and C; f4 (2), f5 (none, 1): mean 1.5, score 3.
    expect(problems.map((t) => [t.name, t.customers, t.findings, t.meanWeight, t.score])).toEqual([
      ["Sync", 2, 3, 2, 4],
      ["Export", 2, 2, 1.5, 3],
    ]);
  });

  it("counts praise apart and never ranks it as a problem", () => {
    const { problems, praise } = rankThemes(themes, findings, customers);
    expect(problems.map((t) => t.name)).not.toContain("Speed");
    expect(praise).toEqual([{ name: "Speed", customers: 1, findings: 1, findingIds: ["f6"], customerIds: ["C"] }]);
  });

  it("counts only the customers who pass the filter", () => {
    const { problems, praise } = rankThemes(themes, findings, customers, { plan: ["pro"] });
    // A and C only. Sync: A, f1 and f2: mean 2, score 2. Export: C, f5: score 1.
    expect(problems.map((t) => [t.name, t.customers, t.score])).toEqual([
      ["Sync", 1, 2],
      ["Export", 1, 1],
    ]);
    expect(praise.length).toBe(1);
  });

  it("needs every tag named to match, and any of its values", () => {
    expect(rankThemes(themes, findings, customers, { plan: ["Pro", "Free"], country: ["US"] }).problems.map((t) => t.name)).toEqual(["Export", "Sync"]);
    expect(rankThemes(themes, findings, customers, { size: ["1"] })).toEqual({ problems: [], praise: [] });
  });
});
