import { describe, expect, it } from "vitest";
import type { Conversation } from "@/lib/business/conversation";
import { followUp, markFor, markOf, newSince } from "@/lib/business/followup";
import { guideOf } from "@/lib/business/guide";
import type { Problem } from "@/lib/business/report";
import type { Moment, MomentKind } from "@/lib/business/types";

const moment = (id: string, kind: MomentKind, who: Moment["who"] = "customer"): Moment => ({ id, conversation: id.split("-")[0], kind, who, quote: `quote ${id}`, lines: [`L${id.split("-")[1]}`], summary: "s", severity: "medium" });
const problem = (over: Partial<Problem>): Problem => ({ title: "Setup takes longer than we say", fix: "promise", question: "How long does it take?", fact: "", moments: [], good: [], conversations: [], customers: [], lostCustomers: 0, salesCalls: 0, lostCalls: 0, wonCalls: 0, tooFewCalls: true, answered: null, people: 0, firstDate: "", ...over });
const talks = Array.from({ length: 30 }, (_, i): Conversation => ({ id: `${i + 1}`, type: "sales", date: `2026-01-${String(i + 1).padStart(2, "0")}`, result: "", customer: `Company ${i + 1}`, person: "", lines: [] }));

const byId = new Map(talks.map((t) => [t.id, t]));

describe("the answer guide", () => {
  it("puts the question first, what was said and a clear, true answer side by side", () => {
    const [card] = guideOf({ main: [problem({ moments: [moment("1-1", "problem"), moment("1-2", "open_question"), moment("2-1", "promise", "us")], good: [moment("3-1", "good_answer", "us")], fact: "Three days." })], once: [] }, byId);
    expect(card.question).toBe("How long does it take?");
    expect(card.asked.map((m) => m.id)).toEqual(["1-2", "1-1"]);
    expect([card.said.length, card.good.length, card.differ]).toEqual([1, 1, true]);
    // A conversation holds the answer, so the description is not needed.
    expect(card.fact).toBe("");
  });

  it("shows the description's fact when no conversation holds the answer, and nothing when neither does", () => {
    const moments = [moment("1-1", "weak_answer", "us"), moment("1-2", "open_question")];
    expect(guideOf({ main: [problem({ moments, fact: "Three days." })], once: [] }, byId)[0].fact).toBe("Three days.");
    expect(guideOf({ main: [], once: [problem({ moments })] }, byId)[0]).toMatchObject({ fact: "", good: [] });
  });

  it("has no card for a problem that no question or answer of ours is part of", () => {
    expect(guideOf({ main: [problem({ moments: [moment("1-1", "need")] })], once: [] }, byId)).toEqual([]);
  });

  // PQ-91: the report says to agree on one answer, so the guide may not say that there is no question.
  it("has a card for a problem to agree one answer on, though nobody asked and nobody of ours answered", () => {
    const [card] = guideOf({ main: [problem({ fix: "missing_answer", moments: [moment("1-1", "problem")] })], once: [] }, byId);
    expect(card).toMatchObject({ said: [], good: [], asked: [{ id: "1-1" }] });
  });

  it("puts answers from won calls first, then open ones, customer service and lost calls", () => {
    const ended = new Map([["1", "sales", "lost"], ["2", "service", ""], ["3", "sales", "open"], ["4", "sales", "won"]].map(([id, type, result]) => [id, { ...talks[0], id, type, result } as Conversation]));
    const good = ["1", "2", "3", "4"].map((id) => moment(`${id}-1`, "good_answer", "us"));
    const [card] = guideOf({ main: [problem({ moments: [moment("1-2", "weak_answer", "us")], good })], once: [] }, ended);
    expect(card.good.map((m) => m.conversation)).toEqual(["4", "3", "2", "1"]);
  });

  it("has a card for a missing offer only when our side said something wrong or unsure about it", () => {
    const asked = [moment("1-1", "need"), moment("1-2", "open_question")];
    const good = [moment("2-1", "good_answer", "us")];
    expect(guideOf({ main: [problem({ fix: "offer", moments: asked, good })], once: [] }, byId)).toEqual([]);
    expect(guideOf({ main: [problem({ fix: "offer", moments: [...asked, moment("3-1", "weak_answer", "us")], good })], once: [] }, byId)).toHaveLength(1);
  });
});

describe("what a card may say", () => {
  const card = (over: Partial<Problem>) => guideOf({ main: [problem(over)], once: [] }, byId)[0];

  it("does not call words of ours unsure that were cut from a line with a clear answer", () => {
    const good = [moment("1-2", "good_answer", "us")];
    expect(card({ moments: [moment("1-2", "weak_answer", "us"), moment("1-1", "open_question")], good })).toMatchObject({ said: [], differ: false });
    expect(card({ fix: "offer", moments: [moment("1-2", "weak_answer", "us")], good })).toBeUndefined();
    // Another line, or the same line number of another conversation, is another answer.
    expect(card({ moments: [moment("1-3", "weak_answer", "us"), moment("2-2", "promise", "us")], good })).toMatchObject({ differ: true, said: [{ id: "1-3" }, { id: "2-2" }] });
  });

  it("puts questions first, and calls them asked only when all of them are questions", () => {
    const question = { ...moment("2-1", "problem"), quote: "How long?" };
    const moments = [moment("1-1", "need"), question, moment("3-1", "weak_answer", "us")];
    expect(card({ moments })).toMatchObject({ asks: false, asked: [{ id: "2-1" }, { id: "1-1" }] });
    expect(card({ moments: [question, moments[2]] }).asks).toBe(true);
    expect(card({ moments: [moments[0], moments[2]] }).asks).toBe(false);
  });
});

describe("the follow-up", () => {
  const raised = (...conversations: string[]) => problem({ conversations });

  it("counts customers before and after the date, out of the conversations on each side", () => {
    expect(followUp(raised("1", "2", "3", "20"), talks, "2026-01-11")).toEqual({ date: "2026-01-11", before: { customers: 3, conversations: 10 }, after: { customers: 1, conversations: 20 }, undated: 0, state: "raised" });
    const same = talks.map((t) => ({ ...t, customer: "One" }));
    expect(followUp(raised("1", "2"), same, "2026-01-11").before.customers).toBe(1);
  });

  it("says that it is not raised since only with 5 conversations after the date", () => {
    expect(followUp(raised("1", "2"), talks, "2026-01-26").state).toBe("not_raised");
    expect(followUp(raised("1", "2"), talks, "2026-01-27").state).toBe("too_early");
    expect(followUp(raised("1", "30"), talks, "2026-01-30").state).toBe("raised");
    expect(followUp(raised("1"), talks.map((t) => ({ ...t, date: "" })), "2026-01-01")).toMatchObject({ state: "no_date", undated: talks.length, before: { conversations: 0 } });
    // Undated conversations without the problem are named and conclude nothing.
    expect(followUp(raised("1"), talks.map((t) => (t.id === "2" ? { ...t, date: "" } : t)), "2026-01-20")).toMatchObject({ state: "not_raised", undated: 1 });
  });

  it("calls a problem new only when many conversations before it did not have it", () => {
    expect(newSince(problem({ firstDate: "2026-01-21" }), talks)).toBe("2026-01-21");
    expect(newSince(problem({ firstDate: "2026-01-20" }), talks)).toBeNull();
    expect(newSince(problem({}), talks)).toBeNull();
    expect(newSince(problem({ firstDate: "2026-01-21", conversations: ["1", "21"] }), talks.map((t) => (t.id === "1" ? { ...t, date: "" } : t)))).toBeNull();
  });

  it("finds a marked problem again after the groups are made anew", () => {
    const old = problem({ moments: [moment("1-1", "problem"), moment("2-1", "problem")] });
    const mark = markFor(old, "2026-01-11");
    const now = problem({ title: "Other words", moments: [...old.moments, moment("9-1", "problem"), moment("9-2", "problem"), moment("9-3", "problem")] });
    expect(markOf(now, [mark])).toBe(mark);
    expect(markOf(problem({ moments: [moment("5-1", "problem")] }), [mark])).toBeNull();
    expect(markOf(problem({ moments: [] }), [{ momentIds: [], title: "", date: "" }])).toBeNull();
  });
});
