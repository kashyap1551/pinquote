import { describe, expect, it } from "vitest";
import { MODEL } from "@/lib/ai/models";
import { findingSchema, type Finding } from "@/lib/ai/schemas";
import { readFixtures } from "@/lib/day0/key";
import { prepare } from "@/lib/day0/pipeline";
import { CHALLENGERS, firstBatch, plannedUsd, recommend, rematchReport, REMATCH_CAP_USD, runChallengers, runCurrent, type Batch, type Inputs } from "@/lib/day0/rematch";
import data from "@/demo/data.json";
import { loadDemo } from "@/demo/load";
import { viewDemo } from "@/demo/view";
import type { GroqClient } from "@/lib/ai/groq";

// The rematch's machinery (PQ-27), run with stand-ins that answer from the demo's saved results. No network and no AI.

const { key, calls } = readFixtures();
const [top] = viewDemo(loadDemo()).problems;
const inputs: Inputs = {
  key,
  customers: calls.map((c) => ({ id: c.id, name: c.customer, tags: c.tags })),
  calls: prepare(calls),
  fixed: Object.fromEntries(data.calls.map((c) => [c.id, c.findings.map((f) => findingSchema.parse(f) as Finding)])),
  theme: { name: top.name, quotes: top.items.map((f) => ({ id: f.id, kind: f.kind, severity: f.severity, text: f.quote })) },
};
const grouping = { themes: data.themes };
const spec = { problem: [{ text: "The bank feed shows payments twice.", ids: [top.items[0].id] }], stories: [], metric: [], risks: [], questions: [] };
const answerTo = (step: string) => (step.startsWith("extract-") ? { findings: inputs.fixed[step.replace("extract-", "")] ?? [] } : step === "spec" ? spec : grouping);

const batches: string[][] = [];
const batch: Batch = async (requests) => {
  batches.push(requests.map((r) => r.id));
  return new Map(
    requests.map((r) => {
      const step = r.id.slice(r.id.indexOf("_") + 1);
      return [r.id, { reply: { content: [{ type: "text", text: JSON.stringify(answerTo(step.startsWith("group") ? "group" : step)) }], stop_reason: "end_turn", usage: { input_tokens: 1_000, output_tokens: 500 } } }];
    }),
  );
};
const chat: GroqClient["chat"] = async (r) => ({ data: r.schema.parse(answerTo(r.step)), log: { costUsd: 0.001 } as never });

describe("the rematch", () => {
  it("asks each Claude model for the 12 calls, the same grouping and one spec, and then groups what each read", async () => {
    batches.length = 0;
    const { contenders, spentUsd } = await runChallengers(inputs, batch);
    expect(batches.map((b) => b.length)).toEqual([CHALLENGERS.length * (12 + 2), CHALLENGERS.length]);
    expect(new Set(batches.flat()).size).toBe(batches.flat().length);
    for (const id of batches.flat()) expect(id).toMatch(/^[a-zA-Z0-9_-]{1,64}$/);
    for (const c of contenders) {
      expect(c.failed).toEqual([]);
      expect(c.own!.recall.share).toBeGreaterThanOrEqual(0.8);
      expect(c.own!.shownNotFound).toBe(0);
      expect(c.grouping!.topThree.model).toHaveLength(3);
      expect(c.spec!.sections.problem).toHaveLength(1);
    }
    // Haiku: 14 × (1,000 × $0.10 + 500 × $0.50) ÷ 2 and one more grouping; Sonnet the same at $2 and $10.
    expect(spentUsd).toBeCloseTo((15 * (1_000 * 0.1 + 500 * 0.5) + 15 * (1_000 * 2 + 500 * 10)) / 2 / 1_000_000, 6);
  });

  it("stays well under the cap at its worst", async () => {
    expect(plannedUsd(await firstBatch(inputs))).toBeLessThan(REMATCH_CAP_USD);
  });

  it("counts a call that could not be read against that model, and says so", async () => {
    const { contenders } = await runChallengers(inputs, async (requests) => {
      const all = await batch(requests);
      if (all.has("haiku_extract-C2")) all.set("haiku_extract-C2", { failed: "errored" });
      return all;
    });
    const haiku = contenders[0];
    expect(haiku.failed).toEqual(["extract-C2: errored"]);
    expect(haiku.own!.recall.share).toBeLessThan(contenders[1].own!.recall.share);
  });

  it("recommends the cheapest model that passes, and writes it down", async () => {
    const current = await runCurrent(inputs, chat);
    expect(current.failed).toEqual([]);
    const { contenders } = await runChallengers(inputs, batch);
    const all = [current, ...contenders];
    expect(recommend(all, "extract")).toBe("claude-haiku-5-5");
    expect(recommend([current], "extract")).toBe(MODEL);
    const report = rematchReport(all, "2026-12-11 12:00 UTC", { shown: 3, notFound: 0 });
    expect(report).toContain(`|  | ${MODEL} | claude-haiku-5-5 | claude-sonnet-5-5 |`);
    expect(report).toContain("- Extraction (with severity): claude-haiku-5-5");
  });
});
