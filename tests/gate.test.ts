import { describe, expect, it } from "vitest";
import { checkInput, MAX_CHARACTERS, REFUSALS } from "@/lib/transcript/gate";

const talk = (turns: number) => Array.from({ length: turns }, (_, i) => `${i % 2 ? "Maya" : "Sam"}: line ${i + 1}`).join("\n");

const refusal = (input: string) => {
  const gate = checkInput(input);
  return gate.ok ? "passed" : gate.reason;
};

describe("the input gate", () => {
  it("passes ten turns between two people", () => {
    expect(refusal(talk(10))).toBe("passed");
  });

  it("refuses nine turns", () => {
    expect(refusal(talk(9))).toBe("too_few_turns");
  });

  it("counts lines of one speaker in a row as one turn", () => {
    const twoLines = talk(9).replace("Sam: line 1", "Sam: line 1\nSam: and more");
    expect(refusal(twoLines)).toBe("too_few_turns");
  });

  it("refuses one speaker, and text with no speakers", () => {
    expect(refusal(Array.from({ length: 20 }, () => "Sam: hello").join("\n"))).toBe("too_few_speakers");
    expect(refusal("Here is our quarterly plan. It has no speakers at all.")).toBe("too_few_speakers");
  });

  it("refuses a list of labels and values", () => {
    expect(refusal(Array.from({ length: 20 }, (_, i) => `Item ${i}: value`).join("\n"))).toBe("too_few_speakers");
  });

  it("refuses more than 60,000 characters, and passes exactly that many", () => {
    const base = talk(10);
    const exact = `${base} ${"a".repeat(MAX_CHARACTERS - base.length - 1)}`;
    expect(exact.length).toBe(60_000);
    expect(refusal(exact)).toBe("passed");
    expect(refusal(`${exact}a`)).toBe("too_long");
  });

  it("gives a plain reason with every refusal", () => {
    expect(checkInput(talk(2))).toEqual({ ok: false, reason: "too_few_speakers", message: REFUSALS.too_few_speakers });
  });
});
