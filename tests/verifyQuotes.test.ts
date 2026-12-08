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

  it("joins lines across a gap only as parts, and shows the gap", () => {
    const { kept } = one("by hand. We pay $19", ["L3", "L5"]);
    expect(kept[0].quote).toBe("by hand. … We pay $19");
    expect(kept[0].lines).toEqual(["L3", "L5"]);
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

// Worked by hand on invented lines. The customer speaks on L2, L4 and L6; the interviewer in between.
describe("a quote in parts", () => {
  const CALL: Line[] = [
    line(1, "interviewer", "How does the weekly check go?"),
    line(2, "customer", "The bank feed shows some payments twice."),
    line(3, "interviewer", "Twice?"),
    line(4, "customer", "Yes, and it skips others. We pay $19 for that."),
    line(5, "interviewer", "Would a Slack integration help?"),
    line(6, "customer", "Maybe. I check every line by hand."),
  ];
  const check = (quote: string, lines: string[]) => verifyFindings([{ quote, lines }], CALL);
  const shown = (quote: string, lines: string[]) => check(quote, lines).kept.map((k) => [k.quote, k.lines]);
  const why = (quote: string, lines: string[]) => check(quote, lines).dropped[0]?.reason ?? "kept";

  it("keeps two customer lines with an interviewer line between them, as two parts", () => {
    // Part 1 is the longest start of the quote that stands in L2, part 2 is what is left, in L4.
    expect(shown("some payments twice. Yes, and it skips others.", ["L2", "L4"])).toEqual([["some payments twice. … Yes, and it skips others.", ["L2", "L4"]]]);
    // Split at "…" or "...". L3 is named but holds no part, so it is not listed.
    for (const mark of [" … ", "...", " .... "]) {
      expect(shown(`the bank feed shows some payments twice${mark}it skips others`, ["L2", "L3", "L4"])).toEqual([["The bank feed shows some payments twice … it skips others", ["L2", "L4"]]]);
    }
  });

  it("keeps parts of one line in their order, and a quote with the mark at its end", () => {
    expect(shown("The bank feed … payments twice", ["L2"])).toEqual([["The bank feed … payments twice", ["L2"]]]);
    expect(shown("it skips others …", ["L4"])).toEqual([["it skips others", ["L4"]]]);
  });

  it("drops parts out of order", () => {
    expect(why("it skips others … some payments twice", ["L2", "L4"])).toBe("not_found");
    expect(why("and it skips others. some payments twice.", ["L2", "L4"])).toBe("not_found");
    expect(why("payments twice … The bank feed", ["L2"])).toBe("not_found");
  });

  it("drops a quote with a part on an interviewer line", () => {
    expect(why("some payments twice … Would a Slack integration help", ["L2", "L5"])).toBe("not_found");
    expect(why("some payments twice. Would a Slack integration help?", ["L2", "L5"])).toBe("not_found");
  });

  it("drops a part of 5 characters with no number, but keeps one that holds a number", () => {
    expect(why("some payments twice … Maybe", ["L2", "L6"])).toBe("not_found");
    expect(why("some payments twice. Maybe", ["L2", "L6"])).toBe("not_found");
    expect(shown("some payments twice … $19", ["L2", "L4"])).toEqual([["some payments twice … $19", ["L2", "L4"]]]);
  });

  it("drops a part from a line that was not named, with the reason it would have had whole", () => {
    expect(why("some payments twice … check every line", ["L2", "L4"])).toBe("not_found");
    expect(why("I check every line by hand.", ["L2"])).toBe("wrong_lines");
  });
});
