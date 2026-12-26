import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { reportMarkdown } from "@/live/reportText";
import { isUsable, modelOf, needsOf, studyOf, withBusiness, NO_WORK, type Entry, type Work } from "@/live/business";
import { addFiles, lastGrowth, maybeAdded, notTheSame, removeOne, theSame } from "@/live/files";
import { copyText, openCopy } from "@/live/copy";
import { NO_NOTES, type Notes } from "@/live/notes";

// A copy of a report that is opened again (PQ-73). Everything in it is invented.

/** Made on 2026-12-26 by the first version that could save a copy. Never make it again: it shows that old copies still open. */
const FIRST = readFileSync("tests/fixtures/copy-v1.json", "utf8");
type File = { app: string; kind: string; version: number; work: Work; notes: Notes };
const changed = (change: (file: File) => void) => {
  const file = JSON.parse(FIRST) as File;
  change(file);
  return openCopy(JSON.stringify(file));
};
const good = (opened: ReturnType<typeof openCopy>) => {
  if (typeof opened === "string") throw new Error(opened);
  return opened;
};
const shown = (opened: ReturnType<typeof openCopy>) => {
  const { work, notes } = good(opened);
  return reportMarkdown(modelOf(studyOf(work)), notes, "x", "x");
};

describe("a copy", () => {
  it("made by the first version opens, with its report, its marks and its notes", () => {
    const { work, notes } = good(openCopy(FIRST));
    const { report, study } = modelOf(studyOf(work));
    expect([report.conversations, report.customers, report.main.map((p) => [p.title, p.customers.length, p.lostCustomers, p.fact]), study.dropped]).toEqual([3, 3, [["Setup takes longer than we say", 3, 3, "Setup takes three working days."]], 1]);
    expect([notes.wrong[0].note, notes.fixed[0].date, work.people.length]).toEqual(["A note, invented.", "2026-03-02", 2]);
    expect(shown(openCopy(FIRST))).toContain("A note, invented.");
  });

  it("saved and opened again is the same", () => {
    const { work, notes } = good(openCopy(FIRST));
    expect(openCopy(copyText(work, notes))).toEqual({ work, notes });
    expect(openCopy(copyText(NO_WORK, NO_NOTES))).toEqual({ work: NO_WORK, notes: NO_NOTES });
  });

  it("changed by hand shows no invented quote", () => {
    const fake = "They told us the oven burned the shop down.";
    const quote = changed((file) => (file.work.read.c1.moments[0].quote = fake));
    expect([shown(quote).includes(fake), modelOf(studyOf(good(quote).work)).study.dropped]).toEqual([false, 2]);
    // The words are there, but in another line, on the other side, or in another conversation.
    for (const change of [{ lines: ["L2"] }, { who: "us" as const }, { kind: "promise" as const, who: "us" as const }, { conversation: "c2" }, { quote: "It took 8 days." }])
      expect(good(changed((file) => Object.assign(file.work.read.c1.moments[0], change))).work.read.c1.moments).toEqual([]);
  });

  it("changed by hand makes no count larger", () => {
    const doubled = changed((file) => {
      file.work.groups!.push({ ...file.work.groups![0], title: "The same again" });
      file.work.groups![0].momentIds.push(...file.work.groups![0].momentIds, "c9-made-up");
      file.work.read.c2.moments.push({ ...file.work.read.c1.moments[0], conversation: "c2" });
      file.work.read.c9 = file.work.read.c1;
    });
    const { report } = modelOf(studyOf(good(doubled).work));
    expect([report.main.map((p) => [p.title, p.customers.length, p.moments.length]), report.conversations]).toEqual([[["Setup takes longer than we say", 3, 3]], 3]);
    expect(good(changed((file) => (file.work.groups![0].fact = "Setup is free for everybody."))).work.groups![0].fact).toBe("");
    // A speaker who says nothing is nobody.
    expect(good(changed((file) => file.work.entries[0].draft!.speakers.push("Boss"))).work.entries[0].draft!.speakers).toHaveLength(2);
  });

  it("that is something else, newer, cut off or out of shape gives its own sentence and no empty page", () => {
    for (const text of ["", "hello", "[]", "null", '{"a":1}', JSON.stringify({ app: "other", kind: "report", version: 1 }), "\u0000\u0001"]) expect(openCopy(text)).toBe("not_copy");
    expect(changed((file) => (file.version = 2))).toBe("newer");
    expect(openCopy(FIRST.slice(0, 900))).toBe("damaged");
    const broken: ((file: File) => void)[] = [
      (file) => (file.work = null as never),
      (file) => (file.notes = { wrong: 1 } as never),
      (file) => (file.notes.fixed[0].date = "2026-99-99"),
      (file) => (file.work.entries[0].draft!.date = "<b>today</b>"),
      (file) => (file.work.entries[1].key = "c1"),
      (file) => (file.work.entries[1].key = "__proto__"),
      (file) => (file.work.entries[0].grown = [{ id: 1, at: 500, added: 1, apart: true }]),
      (file) => (file.work.entries[0].grown = [{ id: 1, at: 1.5, added: 1, apart: true }]),
      (file) => (file.work.entries = Array.from({ length: 61 }, (_, i) => ({ ...file.work.entries[0], key: `c${i + 1}` }))),
      (file) => (file.work.read.c1.moments = Array(1_501).fill(file.work.read.c1.moments[0])),
      (file) => (file.work.groups![0].fix = "burn" as never),
    ];
    for (const change of broken) expect(changed(change), String(change)).toBe("damaged");
  });

  it("may hold HTML: it stays text, and a question about a conversation that is gone is no question", () => {
    const html = '<img src=x onerror="alert(1)">';
    const opened = changed((file) => {
      file.work.groups![0].title = html;
      file.work.entries[0].same = "c77";
    });
    expect([/(?<!\\)<img/.test(shown(opened)), shown(opened).includes("\\<img"), good(opened).work.entries[0].same]).toEqual([false, true, undefined]);
  });
});

/** A conversation of `turns` turns, for a file somebody made up. */
const long = (entry: Entry, turns: { speaker: string; text: string }[]): Entry => ({ ...entry, draft: { ...entry.draft!, turns } });

describe("a copy that somebody made up", () => {
  it("shows a quote only in the conversation's own words, with a mark where words are left out", () => {
    const joined = changed((file) => {
      const { turns } = file.work.entries[0].draft!;
      turns[3].text = "We would never leave because the oven works.";
      turns[7].text = "Your setup was a complete disaster for us.";
      Object.assign(file.work.read.c1.moments[0], { quote: "We would never Your setup was a complete disaster", lines: ["L4", "L8"] });
    });
    expect(shown(joined)).not.toContain("never Your setup");
    const loud = good(changed((file) => Object.assign(file.work.read.c1.moments[0], { quote: "IT TOOK 7 DAYS.", lines: ["L2", "L4", "L4"] })));
    expect(loud.work.read.c1.moments[0]).toMatchObject({ quote: "It took 7 days.", lines: ["L4"] });
    // A word here and a word there prove nothing.
    expect(good(changed((file) => (file.work.read.c1.moments[0].quote = "It … took 7 days."))).work.read.c1.moments).toEqual([]);
    expect(good(changed((file) => (file.work.read.c1.moments[0].lines = ["[4]"]))).work.read.c1.moments).toEqual([]);
  });

  it("can't make a count larger, or name one of our people as a customer", () => {
    const many = good(changed((file) => {
      const [moment] = file.work.read.c1.moments;
      for (let i = 0; i < 40; i++) {
        file.work.read.c1.moments.push({ ...moment, id: `new-${i}` });
        file.work.groups![0].momentIds.push(`new-${i}`);
      }
      file.work.failed = ["c1", "c1", "c2", "c9"];
    })).work;
    const { study, report } = modelOf(studyOf(many));
    expect([report.main[0].moments.length, study.failed, study.partly, many.failed]).toEqual([3, 0, 0, []]);
    expect(changed((file) => (file.work.read.c1.dropped = 1.7e308))).toBe("damaged");
    const ours = shown(changed((file) => (file.work.entries[0].draft!.customer = "Ana Silva")));
    expect([ours.includes("Ana Silva"), ours.includes("Customer 1 without a name")]).toEqual([false, true]);
  });

  it("can't break the page: rows that point at nothing, at themselves or at each other", () => {
    const row = (entry: Entry, more: Partial<Entry>) => Object.assign(entry, more);
    const files: ((file: File) => void)[] = [
      ({ work }) => (row(work.entries[0], { draft: null, bad: "twice" }), row(work.entries[1], { same: "c1" })),
      ({ work }) => (row(work.entries[0], { chat: "z", same: "c2" }), row(work.entries[1], { chat: "z", same: "c1" })),
      ({ work }) => work.entries.push({ ...work.entries[0], key: "c4", draft: null, bad: "twice", same: "c1", chat: "q", grown: [{ id: 1, at: null, added: 1, apart: true }] }),
      ({ work }) => row(work.entries[0], { bad: "twice", same: "c2" }),
      ({ work }) => row(work.entries[0], { draft: { ...work.entries[0].draft!, turns: [] } }),
    ];
    for (const change of files)
      for (const groups of [true, false]) {
        const { work } = good(changed((file) => (change(file), groups || (file.work.groups = null))));
        for (const entry of work.entries) {
          expect(() => [needsOf(entry), maybeAdded(work.entries, entry), removeOne(work.entries, entry.key)]).not.toThrow();
          if (entry.same) expect(() => theSame(work.entries, entry.key, () => false)).not.toThrow();
          if (entry.same || lastGrowth(work.entries, entry)?.undo) expect(() => notTheSame(work.entries, entry.key)).not.toThrow();
        }
      }
    expect(openCopy(`{"app":"pinquote","kind":"report","version":1,"notes":{},"work":${"[".repeat(200_000)}${"]".repeat(200_000)}}`)).toBe("damaged");
  });

  it("can't make the page stand still", () => {
    const turns = Array.from({ length: 4_000 }, (_, i) => ({ speaker: i === 3_999 ? "Dana" : "Ana Silva", text: "a b" }));
    const lines = turns.map((_, i) => `L${i + 1}`);
    const slow: ((file: File) => void)[] = [
      // A cut at each line.
      ({ work }) => (work.entries[0] = { ...long(work.entries[0], turns.slice(-1_280)), grown: lines.slice(1, 1_280).map((_, i) => ({ id: 1, at: i + 1, added: 1, apart: true })) }),
      // A long quote in no order, and many wrong ones, each in every line.
      ({ work }) => ((work.entries[0] = long(work.entries[0], turns)), Object.assign(work.read.c1.moments[0], { quote: "a ".repeat(2_000), lines })),
      ({ work }) => ((work.entries[0] = long(work.entries[0], turns)), (work.read.c1.moments = lines.slice(0, 700).map((id) => ({ ...work.read.c1.moments[0], id, quote: `not there ${id}`, lines })))),
      ({ work }) => (work.description = "a".repeat(1_000_000)),
    ];
    for (const change of slow) {
      const from = performance.now();
      changed(change);
      expect(performance.now() - from, String(change)).toBeLessThan(15_000);
    }
    // More of the same than any real report holds is refused.
    expect(changed(({ work }) => (work.entries[0] = { ...long(work.entries[0], turns), grown: lines.slice(1, 600).map((_, i) => ({ id: 1, at: i + 1, added: 1, apart: false })) }))).toBe("damaged");
    expect(changed(({ work }) => ((work.entries[0] = long(work.entries[0], turns)), (work.read.c1.moments = lines.slice(0, 1_200).map((id) => ({ ...work.read.c1.moments[0], id, lines })))))).toBe("damaged");
  }, 60_000);
});

describe("an honest copy", () => {
  const files = (text: string, name: string) => addFiles([], [new globalThis.File([text], name)], [{ name: "Ana Silva", role: "service" }]);

  it("keeps an email that only repeats an older one: the conversation stays long enough", async () => {
    const mail = (from: string, to: string, day: number, text: string) => `From: ${from} <${from.split(" ")[0].toLowerCase()}@example.org>\nTo: ${to}\nDate: Mon, ${day} Mar 2026 10:00:00 +0000\nSubject: Oven\n\n${text}\n`;
    const { entries } = await files([mail("Dana Kay", "Ana Silva", 2, "The oven is cold."), mail("Ana Silva", "Dana Kay", 3, "We will send somebody tomorrow."), mail("Dana Kay", "Ana Silva", 4, "> We will send somebody tomorrow.")].join("\n"), "2026-03-02 service Dana Foods.eml");
    const work = { ...NO_WORK, entries };
    expect([entries[0].draft!.messages, isUsable(entries[0])]).toEqual([3, true]);
    expect(good(openCopy(copyText(work, NO_NOTES))).work.entries).toEqual(entries);
  });

  it("opens with a description that is too long and a year that is wrong: both are the person's own", () => {
    expect(good(changed((file) => (file.work.description = "We sell ovens. ".repeat(3_000)))).work.description).toHaveLength(45_000);
    expect(good(changed((file) => (file.work.entries[0].draft!.date = "12026-03-01"))).work.entries[0].draft!.date).toBe("12026-03-01");
  });

  it("brings what was read before a change, which counts again when the change is undone, but no invented quote in it", () => {
    const { work } = good(openCopy(FIRST));
    const other = withBusiness(work, { description: `${work.description} And pans.` });
    expect(Object.keys(other.read)).toEqual([]);
    const back = (text: string) => modelOf(studyOf(withBusiness(good(openCopy(text)).work, { description: work.description }))).report.main.map((p) => p.moments.map((m) => m.quote));
    const file = copyText(other, NO_NOTES);
    expect(back(file)).toEqual([["It took 7 days.", "It took 8 days.", "It took 9 days."]]);
    expect(back(file.replaceAll('"quote":"It took 7 days."', '"quote":"It burned down."'))).toEqual([["It took 8 days.", "It took 9 days."]]);
  });
});
