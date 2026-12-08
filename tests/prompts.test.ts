import { describe, expect, it } from "vitest";
import { EXTRACT_SYSTEM, GROUP_SYSTEM } from "@/lib/ai/prompts";
import { readFixtures } from "@/lib/day0/key";
import { prepare } from "@/lib/day0/pipeline";

// The held-out calls measure the prompt, so none of their words may be in it.
// shortcut: finds copied runs of words, not a paraphrase; a reviewer reads each new example until held-out calls share no problem with seen ones.

const words = (text: string) => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];

const { key, calls } = readFixtures();
const heldOutIds = new Set(key.calls.filter((c) => c.held_out).map((c) => c.id));
const heldOut = prepare(calls.filter((c) => heldOutIds.has(c.id)));

/** Runs of five words from a held-out call, and its sentences of three or four words, that stand in the text given. */
function copied(text: string): string[] {
  const within = ` ${words(text).join(" ")} `;
  return heldOut.flatMap(({ id, transcript }) => {
    // The call as one stream, so that a sentence broken over two lines is still found.
    const stream = words(transcript.lines.map((l) => l.text).join(" "));
    const runs = stream.slice(4).map((_, i) => stream.slice(i, i + 5).join(" "));
    const short = transcript.lines.flatMap((l) => l.text.split(/[.?!]+/).map(words).filter((w) => w.length === 3 || w.length === 4).map((w) => w.join(" ")));
    return [...runs, ...short].filter((run) => within.includes(` ${run} `)).map((run) => `${id}: ${run}`);
  });
}

describe("the prompts and the held-out calls", () => {
  it("hold none of a held-out call's text", () => {
    expect(heldOut.map((c) => c.id)).toEqual(["C9", "C10", "C11", "C12"]);
    expect(copied(`${EXTRACT_SYSTEM}\n${GROUP_SYSTEM}`)).toEqual([]);
  });

  it("would be caught holding one of its sentences", () => {
    for (const { transcript } of heldOut) {
      const sentence = transcript.lines.find((l) => l.role === "customer" && words(l.text).length >= 5)!.text;
      expect(copied(`${EXTRACT_SYSTEM}\n- minor: ${sentence}`)).not.toEqual([]);
    }
  });
});

describe("the extraction prompt", () => {
  it("defines each kind and each level of severity, with at most two examples a level", () => {
    for (const kind of ["pain", "request", "churn_risk", "praise"]) expect(EXTRACT_SYSTEM).toMatch(new RegExp(`^- ${kind}: \\S`, "m"));
    for (const level of ["blocker", "major", "minor"]) {
      const line = EXTRACT_SYSTEM.split("\n").find((l) => l.startsWith(`- ${level}: `))!;
      const examples = line.split("Examples:")[1]?.match(/"[^"]+"/g) ?? [];
      expect(examples.length, level).toBeGreaterThan(0);
      expect(examples.length, level).toBeLessThanOrEqual(2);
    }
  });

  it('asks for summaries that say "the customer"', () => {
    expect(EXTRACT_SYSTEM).toContain('calls the speaker "the customer"');
  });
});
