import { describe, expect, it } from "vitest";
import { answersSchema, marks, overlap, score, type Scored } from "@/lib/day0/rotaplumScore";

// Made-up answers in the shape of the real ones, which no test reads.
const evidence = (...ids: string[]) => ids.map((conversation) => ({ conversation, said_by: "customer", quote: "words" }));
const answers = answersSchema.parse({
  problems: [
    { id: "P1", title: "Late", fix: "promise", scope: "team", evidence: evidence("01", "02", "03", "04"), customers: 4, customers_by_round: {} },
    { id: "P2", title: "No reply", fix: "missing answer", scope: "team", evidence: evidence("03", "05"), customers: 2, customers_by_round: {} },
    { id: "P3", title: "Talks over people", fix: "conversation", scope: "one person", evidence: evidence("06", "07"), customers: 2, customers_by_round: {} },
  ],
  good_answers: [{ problem: "P2", conversation: "08", quote: "words" }],
  one_off: [],
  nothing_wrong: ["08", "09", "10"],
  fix_marked: { problem: "P1", date: "2026-10-01" },
});
const among = new Map(["01", "02", "03", "04", "05", "06", "07", "08", "09", "10"].map((id) => [id, { customer: `c${id}`, text: `the words of ${id}` }]));
const report = (over: Partial<Scored> = {}): Scored => ({ main: [], onePerson: [], quotes: [], ...over });
const problem = (fix: "offer" | "promise" | "missing_answer" | "conversation", ...conversations: string[]) => ({ title: "x", fix, conversations });

describe("the score", () => {
  it("counts a problem as found with 2 shared conversations that are at least half of it", () => {
    const planted = new Set(["01", "02", "03", "04"]);
    expect(overlap(problem("offer", "01", "02"), planted)).toBe(2);
    expect(overlap(problem("offer", "01", "02", "09", "10"), planted)).toBe(2);
    expect(overlap(problem("offer", "01", "02", "08", "09", "10"), planted)).toBe(0);
    expect(overlap(problem("offer", "01", "09"), planted)).toBe(0);
    expect(overlap(problem("offer", "01"), planted)).toBe(1);
    expect(overlap(problem("offer", "01", "01"), planted)).toBe(1);
    expect(overlap(problem("offer"), planted)).toBe(0);
  });

  it("scores a perfect report", () => {
    const s = score(answers, report({ main: [problem("promise", "01", "02", "03"), problem("missing_answer", "03", "05")], onePerson: [problem("conversation", "06", "07")], quotes: [{ quote: "words of 01", conversation: "01" }] }), among);
    expect(s).toEqual({ quotes: 1, quotesNotFound: 0, planted: 3, found: ["P1", "P2", "P3"], missed: [], falseAlarms: [], nothingWrong: 3, fixRight: ["P1", "P2", "P3"] });
  });

  it("does not let one wide group count for two problems, nor two groups for one", () => {
    const s = score(answers, report({ main: [problem("promise", "01", "02", "03", "05"), problem("promise", "03", "04")] }), among);
    expect(s.found).toEqual(["P1"]);
  });

  it("does not count one person's problem when it is shown as the business's", () => {
    expect(score(answers, report({ main: [problem("conversation", "06", "07")] }), among).found).toEqual([]);
    expect(score(answers, report({ main: [problem("conversation", "06", "07")], onePerson: [problem("conversation", "06", "07")] }), among).found).toEqual([]);
    // Also when the problem of the business that holds it stands for another planted one.
    expect(score(answers, report({ main: [problem("promise", "01", "02", "06", "07")], onePerson: [problem("conversation", "06", "07")] }), among).found).toEqual(["P1"]);
    // Nor a problem of the business that is hidden under the one-person line.
    expect(score(answers, report({ onePerson: [problem("promise", "01", "02")] }), among).found).toEqual([]);
  });

  it("counts each conversation with nothing wrong once, and only for main problems", () => {
    const s = score(answers, report({ main: [problem("promise", "01", "02", "08"), problem("offer", "08", "09")], onePerson: [problem("conversation", "10")] }), among);
    expect(s.falseAlarms).toEqual(["08", "09"]);
  });

  it("counts a quote that is not in its conversation, also when one part of it is not", () => {
    const quotes = [
      { quote: "words of 01", conversation: "02" },
      { quote: "the words … of 01", conversation: "01" },
      { quote: "the words … of 02", conversation: "01" },
      { quote: "words", conversation: "99" },
    ];
    expect(score(answers, report({ quotes }), among).quotesNotFound).toBe(3);
  });

  it("asks a part of the conversations only for what 2 of their customers show", () => {
    const some = new Map([...among].filter(([id]) => ["01", "02", "03", "08"].includes(id)));
    expect(score(answers, report(), some)).toMatchObject({ planted: 1, missed: ["P1"], nothingWrong: 1 });
    const sameCustomer = new Map([...some].map(([id, c]) => [id, { ...c, customer: "one" }]));
    expect(score(answers, report(), sameCustomer).planted).toBe(0);
  });

  it("holds the four pass marks", () => {
    const ten = Array.from({ length: 10 }, (_, i) => `P${i}`);
    const s = { quotes: 5, quotesNotFound: 0, planted: 10, found: ten.slice(0, 8), missed: ten.slice(8), falseAlarms: ["1"], nothingWrong: 20, fixRight: ten.slice(0, 7) };
    expect(marks(s)).toEqual({ quotes: true, found: true, falseAlarms: true, fix: true });
    expect(marks({ ...s, quotesNotFound: 1, found: ten.slice(0, 7), falseAlarms: ["1", "2"], fixRight: ten.slice(0, 6) })).toEqual({ quotes: false, found: false, falseAlarms: false, fix: false });
  });
});
