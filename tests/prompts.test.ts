import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { EXTRACT_SYSTEM, extractUser, GROUP_SYSTEM, groupUser, PROMPT_HASH } from "@/lib/ai/prompts";
import { readFixtures, readSetB } from "@/lib/day0/key";
import { prepare } from "@/lib/day0/pipeline";

// The held-out calls measure the prompt, so none of their words may be in it.
// shortcut: finds copied runs of words, not a paraphrase; a reviewer reads each new example until held-out calls share no problem with seen ones.

const words = (text: string) => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];

const { key, calls } = readFixtures();
const heldOutIds = new Set(key.calls.filter((c) => c.held_out).map((c) => c.id));
const setB = prepare(readSetB().calls);
const heldOut = [...prepare(calls.filter((c) => heldOutIds.has(c.id))), ...setB];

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
    expect(heldOut.map((c) => c.id)).toEqual(["C9", "C10", "C11", "C12", "C13", "C14", "C15", "C16"]);
    expect(copied(`${EXTRACT_SYSTEM}\n${GROUP_SYSTEM}`)).toEqual([]);
  });

  it("would be caught holding one of its sentences", () => {
    for (const { transcript } of heldOut) {
      const sentence = transcript.lines.find((l) => l.role === "customer" && words(l.text).length >= 5)!.text;
      expect(copied(`${EXTRACT_SYSTEM}\n- minor: ${sentence}`)).not.toEqual([]);
    }
  });
});

describe("the prompts and set B", () => {
  // Every text of ours that goes to the model, without a call's own words. The client's file holds the sentence sent when it asks once more.
  const prompts = words([EXTRACT_SYSTEM, GROUP_SYSTEM, extractUser([]), groupUser([]), readFileSync("src/lib/ai/groq.ts", "utf8")].join("\n")).join(" ");
  // shortcut: a line of one or two words ("Yes.") stands in any English text, so only lines of three words or more are looked for.
  const lines = setB.flatMap(({ id, transcript }) => transcript.lines.map((l) => ({ id, line: words(l.text) })).filter((l) => l.line.length >= 3));
  const found = (text: string) => lines.filter((l) => ` ${text} `.includes(` ${l.line.join(" ")} `)).map((l) => `${l.id}: ${l.line.join(" ")}`);

  it("holds no line of a set B call", () => {
    expect(lines.length).toBeGreaterThan(100);
    expect(found(prompts)).toEqual([]);
    expect(found(`${prompts} ${lines[0].line.join(" ")}`)).toHaveLength(1);
  });

  // PQ-56 added one rule to the grouping instructions and one clause to the summary instruction (a consequence joins the theme of its cause): hash
  // f875b9d90771 before, which is the prompt of the results in docs/day0 up to 2026-12-16. Approved 2026-12-17 by the reviewer after the owner's eval (docs/day0/PQ-27-REMATCH.md).
  it("is the prompt of PQ-56; set B holds no line of it, and the hash is the one the results will carry", () => {
    expect(PROMPT_HASH).toBe("90bd1cc98ee8");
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
