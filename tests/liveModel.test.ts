import { createElement } from "react";
import { afterEach, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { NONE, Overview } from "@/app/demo/Overview";
import { DEMO, LIVE } from "@/app/wording";
import { brief } from "@/demo/brief";
import { viewDemo } from "@/demo/view";
import { readLive, type LiveResult } from "@/lib/live/pipeline";
import { MAX_LINES } from "@/lib/live/limits";
import { MAX_CHARACTERS, REFUSALS } from "@/lib/transcript/gate";
import { parseTranscript, promptLine } from "@/lib/transcript/parse";
import { liveModel, parseSession, prepareCall, previewPieces, requestBody, type LiveCall, type Session } from "@/live/model";
import { deleteSession, readSession, saveSession } from "@/live/store";
import { CALL_ONE, CALL_TWO, fakeProvider, MADE_UP } from "./fixtures/live";

// Live mode in the browser: what is sent, and the page made from the answer.

const ok = (text: string, speaker?: string) => {
  const call = prepareCall(text, speaker);
  if (!call.ok) throw new Error(call.message);
  return call;
};
const CALLS: LiveCall[] = [
  { name: "Northwind Traders", plan: "Gold tier", country: "Freedonia", lines: ok(CALL_ONE).lines },
  { name: "Southbank Studio", plan: "", country: "", lines: ok(CALL_TWO).lines },
];

describe("a call before it is sent", () => {
  it("is numbered, with addresses and numbers removed", () => {
    const call = ok(CALL_ONE);
    expect([call.emails, call.phones]).toEqual([1, 1]);
    expect(call.lines.map((line) => line.id)).toEqual(Array.from({ length: 12 }, (_, i) => `L${i + 1}`));
    expect(call.lines[7].text).toBe("Write to [email removed] or ring [phone removed].");
    expect([call.speakers, call.speaker]).toEqual([["Dana", "Noor"], "Noor"]);
    expect(call.guessed).toContain('"Noor"');
  });

  it("marks and counts every removal, a speaker's own label included", () => {
    const call = ok(CALL_ONE.replaceAll("Noor:", "noor@example.com:"));
    expect([call.emails, call.phones, call.renamed]).toEqual([2, 1, ["Speaker 2"]]);
    expect(previewPieces(call.lines[7], call.renamed)).toEqual(["L8 [customer] ", "Speaker 2", ": Write to ", "[email removed]", " or ring ", "[phone removed]", "."]);
    for (const line of call.lines) expect(previewPieces(line, call.renamed).join("")).toBe(promptLine(line));
    expect(requestBody([{ name: "x", plan: "", country: "", lines: call.lines }])).not.toContain("noor@");
    // A speaker whose label is a name is not marked.
    expect(previewPieces(call.lines[0], call.renamed)).toHaveLength(1);
  });

  it("never gives a renamed speaker the name of another, so the server reads the roles as they were shown", () => {
    // "Speaker 3" is already someone, and the customer, third to speak, is shown by an address.
    const turns = ["Dana", "Speaker 3", "noor@example.com"];
    const text = Array.from({ length: 12 }, (_, i) => `${turns[i % 3]}: This is turn number ${i + 1}.`).join("\n");
    const call = ok(text, "noor@example.com");
    expect(call.renamed).toEqual(["Speaker 4"]);
    const sent = JSON.parse(requestBody([{ name: "x", plan: "", country: "", lines: call.lines }])).calls[0] as { customer: string; lines: { speaker: string }[] };
    expect(sent.lines.map((line) => line.speaker === sent.customer)).toEqual(call.lines.map((line) => line.role === "customer"));
  });

  it("refuses more lines than the server takes, and says so", () => {
    const many = Array.from({ length: MAX_LINES + 1 }, (_, i) => `${i % 2 ? "B" : "A"}: x`).join("\n");
    expect(many.length).toBeLessThan(MAX_CHARACTERS);
    expect(prepareCall(many)).toEqual({ ok: false, message: LIVE.tooManyLines });
  });

  it("takes the visitor's choice of customer, and forgets one that no longer speaks", () => {
    const chosen = ok(CALL_ONE, "Dana");
    expect([chosen.speaker, chosen.guessed, chosen.lines[0].role, chosen.lines[1].role]).toEqual(["Dana", null, "customer", "interviewer"]);
    expect(ok(CALL_ONE, "Nobody").speaker).toBe("Noor");
  });

  it("says why it is refused", () => {
    expect(prepareCall("Just some notes about a meeting.")).toMatchObject({ ok: false, message: REFUSALS.too_few_speakers });
    expect(prepareCall("a".repeat(MAX_CHARACTERS + 1))).toMatchObject({ ok: false, message: REFUSALS.too_long });
    // A removal can make a call longer than the limit it was under.
    const filler = `\nNoor: ${"word ".repeat(11_900)}`;
    const short = `${CALL_ONE}${filler}`.slice(0, MAX_CHARACTERS - 200) + "\nDana: Fine.\nNoor: a@b.co ".repeat(1) + "a@b.co ".repeat(20);
    expect(short.length).toBeLessThanOrEqual(MAX_CHARACTERS);
    expect(prepareCall(short)).toMatchObject({ ok: false, message: REFUSALS.too_long });
  });

  it("sends the lines and who the customer is, never what was typed beside them", () => {
    const body = requestBody(CALLS);
    for (const typed of ["Northwind", "Southbank", "Gold tier", "Freedonia", "noor@example.com", "7946"]) expect(body).not.toContain(typed);
    expect(JSON.parse(body).calls.map((call: { customer: string }) => call.customer)).toEqual(["Noor", "Sam"]);
    expect(Object.keys(JSON.parse(body).calls[0].lines[0])).toEqual(["speaker", "text"]);
    expect(JSON.parse(body).calls[0].lines).toHaveLength(parseTranscript(CALL_ONE).lines.length);
  });
});

async function session(): Promise<Session> {
  const transcripts = [parseTranscript(CALL_ONE), parseTranscript(CALL_TWO)];
  return { calls: CALLS, result: await readLive(transcripts, fakeProvider().provider) };
}

describe("the page made from the answer", () => {
  it("looks for every quote again, leaves out what it does not find and says how many", async () => {
    const { calls, result } = await session();
    const tampered: LiveResult = structuredClone(result);
    tampered.calls[1].findings[0].quote = MADE_UP;
    const model = liveModel({ calls, result: tampered });
    expect(JSON.stringify(model)).not.toContain(MADE_UP);
    expect(model.findings.map((f) => f.id)).toEqual(["F1", "F2", "F3", "F4"]);
    expect(model.themes[0]).toEqual({ name: "Export fails", findingIds: ["F1"] });
    // Two dropped by the server, one here.
    expect(model.note).toBe(LIVE.note(2, 3));
    expect([model.label, viewDemo(model).calls]).toEqual([LIVE.label, 2]);
  });

  it("shows a call with no plan or country without a gap in its words", async () => {
    const model = liveModel(await session());
    expect(model.countries).toEqual({ Freedonia: "Freedonia" });
    const html = renderToStaticMarkup(createElement(Overview, { model, filter: NONE }));
    expect(html).not.toMatch(/undefined|, ,|, </);
    expect(html).toContain(DEMO.planName(""));
    expect(html).toContain(LIVE.label);
    expect(html).not.toContain(DEMO.note(2));
    // No chip without a name.
    expect(html).not.toMatch(/class="ds-chip"[^>]*><\/button>/);
    const text = brief(model);
    expect(text).toContain(model.note);
    expect(text).not.toContain("Demo:");
  });

  it("says there are no problems when nothing was found, not that a filter hid them", () => {
    const empty: Session = { calls: CALLS, result: { calls: [{ findings: [], dropped: 0 }, { findings: [], dropped: 0 }], themes: [], ungrouped: [] } };
    const model = liveModel(empty);
    const html = renderToStaticMarkup(createElement(Overview, { model, filter: NONE }));
    expect(html).toContain(DEMO.noProblems);
    expect(html).not.toContain(DEMO.empty);
    expect(brief(model)).toContain(DEMO.noProblems);
  });

  // An AI step that goes wrong must not read as "your customers raised nothing" (PQ-16).
  it("does not say there are no problems when the grouping left every one of them out of a theme", async () => {
    const { calls, result } = await session();
    const ids = result.calls.flatMap((call) => call.findings.map((f) => f.id));
    const model = liveModel({ calls, result: { ...result, themes: [], ungrouped: ids } });
    const loose = model.findings.filter((f) => f.kind !== "praise").length;
    expect(loose).toBeGreaterThan(1);
    for (const text of [renderToStaticMarkup(createElement(Overview, { model, filter: NONE })), brief(model)]) {
      expect(text).toContain(DEMO.onlyLoose(loose));
      expect(text).not.toContain(DEMO.noProblems);
    }
  });

  it("does not say there are no problems when the quote check left every finding out", () => {
    const model = liveModel({ calls: CALLS, result: { calls: [{ findings: [], dropped: 2 }, { findings: [], dropped: 1 }], themes: [], ungrouped: [] } });
    for (const text of [renderToStaticMarkup(createElement(Overview, { model, filter: NONE })), brief(model)]) {
      expect(text).toContain(DEMO.noneHeld);
      expect(text).not.toContain(DEMO.noProblems);
    }
  });

  it("reads back what it saved, and nothing else", async () => {
    const saved = await session();
    expect(parseSession(JSON.stringify(saved))).toEqual(saved);
    for (const text of ["", "{", "{}", JSON.stringify({ ...saved, calls: saved.calls.slice(1) })]) expect(parseSession(text)).toBeNull();
  });
});

describe("more plans than colours", () => {
  it("shows the two largest and all the others together", () => {
    const plans = ["A", "A", "B", "C", "D"];
    const model = liveModel({
      calls: plans.map((plan, i) => ({ name: `Customer ${i + 1}`, plan, country: "", lines: ok(CALL_TWO).lines })),
      result: {
        calls: plans.map((_, i) => ({ findings: [{ id: `F${i + 1}`, kind: "pain", severity: "major", summary: "Exports break.", quote: "The export breaks for me too", lines: ["L4"] }], dropped: 0 })),
        themes: [{ name: "Export fails", findingIds: plans.map((_, i) => `F${i + 1}`) }],
        ungrouped: [],
      },
    });
    const html = renderToStaticMarkup(createElement(Overview, { model, filter: NONE }));
    const from = html.indexOf('aria-labelledby="panel-ring"');
    const ring = html.slice(from, html.indexOf("</section>", from));
    expect(ring.match(/<circle/g)).toHaveLength(3);
    const legend = [...ring.matchAll(/<li[^>]*>.*?<\/li>/g)].map((row) => row[0].replace(/<[^>]+>/g, ""));
    expect(legend).toEqual([`${DEMO.planName("A")}2`, `${DEMO.planName("B")}1`, `${DEMO.otherPlans}2`]);
  });
});

describe("deleting", () => {
  afterEach(() => vi.unstubAllGlobals());
  const storage = (over: Partial<Storage> = {}) => {
    const held = new Map<string, string>();
    vi.stubGlobal("localStorage", { getItem: (key: string) => held.get(key) ?? null, setItem: (key: string, value: string) => void held.set(key, value), removeItem: (key: string) => void held.delete(key), ...over });
  };
  const refuses = () => {
    throw new Error("blocked");
  };

  it("removes what was saved", () => {
    storage();
    expect(saveSession({ a: 1 })).toBe(true);
    expect(deleteSession()).toBe(true);
    expect(readSession()).toBeNull();
  });

  it("says so when the browser will not remove what it saved", () => {
    storage({ removeItem: refuses });
    saveSession({ a: 1 });
    expect(deleteSession()).toBe(false);
  });

  it("has nothing to fail at when the results were never saved", () => {
    storage({ setItem: refuses, removeItem: refuses });
    expect(saveSession({ a: 1 })).toBe(false);
    expect(readSession()).toBe('{"a":1}');
    expect(deleteSession()).toBe(true);
    expect(readSession()).toBeNull();
  });
});
