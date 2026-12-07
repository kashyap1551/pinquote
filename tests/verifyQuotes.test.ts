import { describe, expect, it } from "vitest";
import { findQuote, normalize, verifyFindings } from "@/lib/evidence/verify";
import type { Line } from "@/lib/transcript/parse";

const line = (n: number, role: Line["role"], text: string): Line => ({ id: `L${n}`, speaker: role === "customer" ? "Maya" : "Sam", role, text });

const LINES: Line[] = [
  line(1, "interviewer", "Would a Slack integration help you?"),
  line(2, "customer", "The bank sync drops payments — it’s  really bad."),
  line(3, "customer", "So I check every one by hand."),
  line(4, "interviewer", "Every one?"),
  line(5, "customer", "We pay $19 a month and have 15 users."),
];

const one = (quote: string, lines: string[]) => verifyFindings([{ quote, lines }], LINES);
const reason = (quote: string, lines: string[]) => one(quote, lines).dropped[0]?.reason ?? "kept";

describe("normalising", () => {
  it("ignores case, spacing, kinds of quote marks and dashes, and characters of no width", () => {
    expect(normalize("  It’s “SLOW”\u200b – very\n slow ")).toBe('it\'s "slow"-very slow');
  });
});

describe("the quote check", () => {
  it("keeps a quote from the named line, in the transcript's own words", () => {
    const { kept, dropRate } = one("the bank sync drops payments - it's really bad", ["L2"]);
    expect(kept[0].quote).toBe("The bank sync drops payments — it’s  really bad");
    expect(kept[0].lines).toEqual(["L2"]);
    expect(kept[0].claimed).toEqual({ quote: "the bank sync drops payments - it's really bad", lines: ["L2"] });
    expect(dropRate).toBe(0);
  });

  it("lets a quote run over lines that follow one another", () => {
    const { kept } = one("it's really bad. So I check every one", ["L2", "L3"]);
    expect(kept[0].lines).toEqual(["L2", "L3"]);
    expect(kept[0].quote).toBe("it’s  really bad. So I check every one");
  });

  it("narrows the lines to the ones that hold the quote", () => {
    expect(one("So I check every one by hand.", ["L1", "L2", "L3", "L4"]).kept[0].lines).toEqual(["L3"]);
  });

  it("does not join lines across a gap", () => {
    expect(reason("by hand. We pay $19", ["L3", "L5"])).toBe("not_found");
  });

  it("drops words that are not in the transcript", () => {
    expect(reason("The bank sync is fine", ["L2"])).toBe("not_found");
  });

  it("drops a quote on the wrong lines", () => {
    expect(reason("So I check every one by hand.", ["L2"])).toBe("wrong_lines");
    expect(reason("So I check every one by hand.", ["L99"])).toBe("wrong_lines");
  });

  it("drops the interviewer's words, named rightly or not", () => {
    expect(reason("Would a Slack integration help", ["L1"])).toBe("interviewer_words");
    expect(reason("Would a Slack integration help", ["L2"])).toBe("interviewer_words");
  });

  it("drops a quote too short to prove anything, but keeps a price", () => {
    expect(reason("by hand", ["L3"])).toBe("too_short");
    expect(reason("$19", ["L5"])).toBe("kept");
  });

  it("never cuts a word or a number in two", () => {
    expect(findQuote("We have 15 users.", "5 users")).toBeNull();
    expect(findQuote("It costs $1.50 now", "$1")).toBeNull();
    expect(reason("ank sync drops", ["L2"])).toBe("not_found");
  });

  it("works out the drop rate", () => {
    const result = verifyFindings(
      [
        { quote: "check every one by hand", lines: ["L3"] },
        { quote: "nobody said this", lines: ["L3"] },
        { quote: "Would a Slack integration help", lines: ["L1"] },
        { quote: "have 15 users", lines: ["5"] },
      ],
      LINES,
    );
    expect(result.kept.length).toBe(2);
    expect(result.dropRate).toBe(0.5);
    expect(verifyFindings([], LINES).dropRate).toBe(0);
  });
});
