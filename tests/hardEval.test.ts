import { describe, expect, it, vi } from "vitest";
import { encodeWav, SAMPLE_RATE } from "@/lib/audio/wav";
import { HARD_IDS } from "@/lib/day0/hardSet";
import { HARD_MAX_CALLS, HARD_MAX_USD, hardAudioEval, judge, type HardRow } from "@/lib/day0/hardEval";
import type { AudioEval } from "@/lib/day0/audioEval";
import { audioStandIn } from "./fixtures/audioStandIn";

// PQ-42: the run on the hard recordings. How a candidate is judged against the bars, and the run itself against stand-ins: a dry run sends
// nothing and prints its plan, its cost and its limits; a real one needs the owner's go.

const row = (candidate: string, id: string, speakers: number, found: number, total = 6): HardRow => ({ candidate, id, result: { words: 100, accuracy: 0.9, speakers }, found, total, seconds: 5, cost: 0.002, unknown: 0 });
const perfect = (candidate: string) => HARD_IDS.map((id) => row(candidate, id, 1, 6));

describe("judging a candidate against the bars", () => {
  it("passes when every condition holds, all 12 recordings are done, and the whole reaches its bar", () => {
    const [verdict] = judge(["x"], perfect("x"));
    expect(verdict.pass).toBe(true);
    expect(verdict.line).toMatch(/^PASS +x/);
  });

  it("fails, and names the condition, when one is below its bar (crosstalk's quotes: 60%)", () => {
    const rows = perfect("x").map((r) => (r.id.endsWith("crosstalk") ? { ...r, found: 3 } : r));
    // 6 of 12 = 50%: below 60%.
    const [verdict] = judge(["x"], rows);
    expect(verdict.pass).toBe(false);
    expect(verdict.line).toContain("crosstalk");
    // 4 of 6 and 4 of 6, 8 of 12 = 67%: at or above the bar for crosstalk, and the whole is still above 75%.
    expect(judge(["x"], perfect("x").map((r) => (r.id.endsWith("crosstalk") ? { ...r, found: 4 } : r)))[0].pass).toBe(true);
  });

  it("fails when the whole is below its bar although every condition holds", () => {
    // Every condition exactly at its own bar for speakers (90, 90, 80, 80, 80, 70): together 81.7%, under the 85% asked of the whole.
    const at: Record<string, number> = { "clean-us": 0.9, "clean-uk": 0.9, cafe: 0.8, phone: 0.8, quiet: 0.8, crosstalk: 0.7 };
    const rows = HARD_IDS.map((id) => row("x", id, at[id.slice(3)], 6));
    const [verdict] = judge(["x"], rows);
    expect(verdict.pass).toBe(false);
    expect(verdict.line).toMatch(/whole/);
    expect(verdict.line).not.toMatch(/below: .*(clean|cafe|phone|quiet|crosstalk)/);
  });

  it("fails a candidate that did not finish a recording", () => {
    const rows = perfect("x").map((r, i) => (i === 3 ? { ...r, result: null, found: 0 } : r));
    const [verdict] = judge(["x"], rows);
    expect(verdict.pass).toBe(false);
    expect(verdict.line).toContain("11 of 12");
  });

  it("judges each candidate on its own rows", () => {
    const verdicts = judge(["a", "b"], [...perfect("a"), ...perfect("b").map((r) => ({ ...r, result: { ...r.result!, speakers: 0.1 } }))]);
    expect(verdicts.map((v) => v.pass)).toEqual([true, false]);
  });
});

function run(over: Partial<AudioEval> = {}) {
  const lines: string[] = [];
  const keep = vi.fn();
  const loadSettings = vi.fn();
  const code = hardAudioEval({ dry: true, env: {}, loadSettings, say: (line) => lines.push(line), send: audioStandIn, read: () => encodeWav(new Int16Array(SAMPLE_RATE * 3)), keep, ...over });
  return { code, lines, keep, loadSettings };
}

describe("the run", () => {
  it("walks both candidates over the 12 recordings against stand-ins, prints its plan, cost and limits, and keeps no result of a dry run", async () => {
    const { code, lines, keep, loadSettings } = run();
    expect(await code).toBe(0);
    const text = lines.join("\n");
    expect(lines.filter((l) => /^\| (groq-haiku|openrouter-voxtral) \| S\d-/.test(l))).toHaveLength(24);
    expect(lines.filter((l) => /^(PASS|FAIL) /.test(l))).toHaveLength(2);
    expect(text).toContain("12 recordings");
    expect(text).toContain(`at most ${HARD_MAX_CALLS} requests and $${HARD_MAX_USD.toFixed(2)}`);
    expect(text).toMatch(/audio alone/);
    expect(text).toContain("PINQUOTE_LIVE_GO=yes npm run eval -- --audio-hard");
    expect(text).toMatch(/worst case allowed for what was sent: \$/);
    expect([keep.mock.calls.length, loadSettings.mock.calls.length]).toEqual([0, 0]);
  });

  it("sends nothing for real without the owner's go, in CI, or without the recordings, and says how to make them", async () => {
    for (const over of [{ dry: false }, { dry: false, env: { PINQUOTE_LIVE_GO: "yes", CI: "1" } }, { read: () => null }] as Partial<AudioEval>[]) {
      const send = vi.fn(audioStandIn);
      const { code, lines, loadSettings } = run({ send, ...over });
      expect(await code).toBe(1);
      expect([send.mock.calls.length, loadSettings.mock.calls.length]).toEqual([0, 0]);
      if ("read" in over) expect(lines.join("\n")).toContain("npm run recordings -- --hard");
    }
  });

  it("leaves the program's own fetch as it was", async () => {
    const before = globalThis.fetch;
    await run().code;
    expect(globalThis.fetch).toBe(before);
  });
});
