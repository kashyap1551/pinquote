import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { deleteFeedback, deleteMarks, exportText, FEEDBACK_KEY, parseFeedback, readFeedback, removeMark, saveMark, type Mark } from "@/feedback/store";

// "This is wrong": a visitor's marks are saved, exported and deleted in the browser, and none of it makes a request.

const mark = (finding: string, over: Partial<Mark> = {}): Mark => ({
  scope: "demo",
  finding,
  reason: "quote",
  note: "An invented note.",
  at: "2026-12-08T10:00:00.000Z",
  customer: "Maya",
  theme: "Currencies",
  kind: "pain",
  severity: "major",
  summary: "The customer cannot bill in euros.",
  quote: "I cannot bill in euros",
  lines: ["L4"],
  ...over,
});

const held = new Map<string, string>();
const fetcher = vi.fn();

beforeEach(() => {
  held.clear();
  vi.stubGlobal("localStorage", { getItem: (key: string) => held.get(key) ?? null, setItem: (key: string, value: string) => void held.set(key, value), removeItem: (key: string) => void held.delete(key) });
  vi.stubGlobal("fetch", fetcher);
  vi.stubGlobal("navigator", { sendBeacon: fetcher });
});
afterEach(() => {
  deleteFeedback();
  vi.unstubAllGlobals();
  fetcher.mockReset();
});

const kept = () => parseFeedback(readFeedback());

describe("saving, export and delete", () => {
  it("keeps one mark for each finding, the demo's apart from the visitor's own", () => {
    expect(kept()).toEqual([]);
    expect(saveMark(mark("F1"))).toBe("saved");
    saveMark(mark("F2", { reason: "theme" }));
    saveMark(mark("F1", { scope: "live", reason: "severity" }));
    saveMark(mark("F1", { reason: "not_real" }));
    expect(kept()!.map((m) => [m.scope, m.finding, m.reason])).toEqual([
      ["demo", "F2", "theme"],
      ["live", "F1", "severity"],
      ["demo", "F1", "not_real"],
    ]);
    expect(held.has(FEEDBACK_KEY)).toBe(true);
    removeMark("demo", "F1");
    expect(kept()!.map((m) => `${m.scope} ${m.finding}`)).toEqual(["demo F2", "live F1"]);
  });

  it("exports what was marked, whole, as a file that can be read alone", () => {
    const marks = [mark("F1"), mark("F2", { theme: null, severity: null })];
    expect(JSON.parse(exportText(marks, "2026-12-08T11:00:00.000Z"))).toEqual({ product: "Pinquote", exported: "2026-12-08T11:00:00.000Z", marks });
  });

  it("deletes them all", () => {
    saveMark(mark("F1"));
    expect(deleteFeedback()).toBe(true);
    expect(held.size).toBe(0);
    expect(kept()).toEqual([]);
  });

  it("deletes from one page only what that page counts and exports", () => {
    saveMark(mark("F1"));
    saveMark(mark("F2", { scope: "live" }));
    expect(deleteMarks("demo")).toBe(true);
    expect(kept()!.map((m) => `${m.scope} ${m.finding}`)).toEqual(["live F2"]);
    expect(deleteMarks("live")).toBe(true);
    expect(held.size).toBe(0);
  });

  it("writes nothing over what it cannot read", () => {
    held.set(FEEDBACK_KEY, "not what this saves");
    expect(kept()).toBeNull();
    expect(saveMark(mark("F1"))).toBe("unreadable");
    expect(held.get(FEEDBACK_KEY)).toBe("not what this saves");
  });

  it("says when the browser would not save, and holds the mark while the page is open", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => null,
      setItem: () => {
        throw new Error("full");
      },
      removeItem: () => {},
    });
    expect(saveMark(mark("F1"))).toBe("memory");
    expect(kept()).toHaveLength(1);
  });
});

it("makes no request: not to save, not to export, not to delete", () => {
  saveMark(mark("F1"));
  exportText(kept()!, "2026-12-08T11:00:00.000Z");
  removeMark("demo", "F1");
  deleteFeedback();
  expect(fetcher).not.toHaveBeenCalled();
});
