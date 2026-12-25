import { describe, expect, it } from "vitest";
import type { Conversation } from "@/lib/business/conversation";
import { followUp, markFor, markOf, newSince } from "@/lib/business/followup";
import { guideOf } from "@/lib/business/guide";
import type { Problem } from "@/lib/business/report";
import type { Moment, MomentKind } from "@/lib/business/types";

const moment = (id: string, kind: MomentKind, who: Moment["who"] = "customer"): Moment => ({ id, conversation: id.split("-")[0], kind, who, quote: `quote ${id}`, lines: ["L1"], summary: "s", severity: "medium" });
const problem = (over: Partial<Problem>): Problem => ({ title: "Setup takes longer than we say", fix: "promise", question: "How long does it take?", fact: "", moments: [], good: [], conversations: [], customers: [], lostCustomers: 0, salesCalls: 0, lostCalls: 0, wonCalls: 0, tooFewCalls: true, people: 0, firstDate: "", ...over });
const talks = Array.from({ length: 30 }, (_, i): Conversation => ({ id: `${i + 1}`, type: "sales", date: `2026-01-${String(i + 1).padStart(2, "0")}`, result: "", customer: `Company ${i + 1}`, person: "", lines: [] }));

describe("the answer guide", () => {
  it("puts the question first, what was said and the answer that worked side by side", () => {
    const [card] = guideOf({ main: [problem({ moments: [moment("1-1", "problem"), moment("1-2", "open_question"), moment("2-1", "promise", "us")], good: [moment("3-1", "good_answer", "us")], fact: "Three days." })], once: [] });
    expect(card.question).toBe("How long does it take?");
    expect(card.asked.map((m) => m.id)).toEqual(["1-2", "1-1"]);
    expect([card.said.length, card.good.length, card.differ]).toEqual([1, 1, true]);
    // A conversation holds the answer, so the description is not needed.
    expect(card.fact).toBe("");
  });

  it("shows the description's fact when no conversation holds the answer, and nothing when neither does", () => {
    const moments = [moment("1-1", "weak_answer", "us"), moment("1-2", "open_question")];
    expect(guideOf({ main: [problem({ moments, fact: "Three days." })], once: [] })[0].fact).toBe("Three days.");
    expect(guideOf({ main: [], once: [problem({ moments })] })[0]).toMatchObject({ fact: "", good: [] });
  });

  it("has no card for a problem that no question or answer of ours is part of", () => {
    expect(guideOf({ main: [problem({ moments: [moment("1-1", "need")] })], once: [] })).toEqual([]);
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
