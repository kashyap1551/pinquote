import { describe, expect, it } from "vitest";
import { REPORT } from "@/app/wording";
import { copyText, openCopy } from "@/live/copy";
import { isUsable, modelOf, NO_WORK, studyOf, ticketsOf, withEntries, withLeft, type Work } from "@/live/business";
import { place, readFiles } from "@/live/files";
import { NO_NOTES } from "@/live/notes";
import { coverOf, reportMarkdown, ticketsLine } from "@/live/reportText";

// PQ-90: of a help desk's long file only the newest 60 are read, and the page says which. Every ticket here is invented.

/** Zendesk's export, one ticket on each line. Ticket i was written on the day `dayOf(i)` gives. */
const exportOf = (tickets: number, dayOf: (i: number) => string, first = 1) =>
  Array.from({ length: tickets }, (_, at) => {
    const i = at + first;
    return JSON.stringify({ ticket: { id: i, requester_id: 1000 + i, comments: [{ author_id: 1000 + i, public: true, plain_body: `The lamp of order ${i} is broken.`, created_at: `${dayOf(i)}T10:00:00Z` }] } });
  }).join("\n");

/** Ticket 1 to 352 in the year before, the last 60 from 3 to 21 December. */
const year = (i: number) => (i > 352 ? `2026-12-${String(3 + Math.floor(((i - 353) * 19) / 60)).padStart(2, "0")}` : new Date(Date.UTC(2026, 0, 1) + i * 86_400_000 * 0.9).toISOString().slice(0, 10));

/** The work after a file was added, as the page does it. */
async function added(work: Work, name: string, text: string): Promise<Work> {
  const placed = place(work.entries, await readFiles([new File([text], name)], []));
  return withLeft(work, withEntries(work, () => placed.entries), placed);
}
const start: Work = { ...NO_WORK, description: "We sell lamps by post." };
const read = (work: Work): Work => ({ ...work, read: Object.fromEntries(work.entries.map((entry) => [entry.key, { moments: [], dropped: 0 }])), groups: [] });
const lineOf = (work: Work) => {
  const tickets = ticketsOf(work, work.entries.filter(isUsable));
  return tickets && ticketsLine(tickets);
};

describe("which tickets are read", () => {
  it("says how many were found, that the newest 60 are read, and which days they cover", async () => {
    const work = await added(start, "tickets.json", exportOf(412, year));
    expect(work.entries).toHaveLength(60);
    expect(lineOf(work)).toBe("The newest 60 of 412 tickets are read, from 3 to 21 December 2026.");
    // Said once: they are not counted a second time as conversations that did not fit.
    expect([work.leftOut, Object.keys(work.left!).length]).toEqual([undefined, 352]);
  });

  it("the same file added again changes nothing, and a saved copy keeps it", async () => {
    const once = await added(start, "tickets.json", exportOf(412, year));
    const twice = await added(once, "tickets (1).json", exportOf(412, year));
    expect(lineOf(twice)).toBe(lineOf(once));
    const opened = openCopy(copyText(read(once), NO_NOTES));
    expect(typeof opened === "string" ? opened : lineOf(opened.work)).toBe(lineOf(once));
  });

  it("stands in the report beside the counts, and in the download", async () => {
    const work = read(await added(start, "tickets.json", exportOf(412, year)));
    const model = modelOf(studyOf(work));
    const line = ticketsLine(model.study.outside!.tickets!);
    expect(line).toBe("The newest 60 of 412 tickets are read, from 3 to 21 December 2026.");
    expect(reportMarkdown(model, NO_NOTES, "x", "x")).toContain(line);
    // The days are not said a second time.
    expect(coverOf(model)).toEqual([]);
  });

  it("does not call them the newest when newer ones did not fit", async () => {
    const old = await added(start, "march.json", exportOf(60, () => "2026-03-02"));
    const later = await added(old, "april.json", exportOf(10, () => "2026-04-09", 61));
    expect(lineOf(later)).toBe(`60 of 70 tickets are read, all of 2 March 2026. ${REPORT.ticketsNewer}`);
  });

  it("says all when all are read, over two months and over two years", async () => {
    expect(lineOf(await added(start, "a.json", exportOf(3, (i) => `2026-0${i}-05`)))).toBe("All 3 tickets are read, from 5 January to 5 March 2026.");
    expect(lineOf(await added(start, "a.json", exportOf(2, (i) => `202${4 + i}-12-28`)))).toBe("All 2 tickets are read, from 28 December 2025 to 28 December 2026.");
    expect(lineOf(await added(start, "a.json", exportOf(1, () => "2026-03-02")))).toBe("The 1 ticket is read, all of 2 March 2026.");
  });

  it("says nothing of tickets for other files", async () => {
    const work = await added(start, "Dana sales.txt", "Us: Hello.\nDana: Broken.\n".repeat(6));
    expect(lineOf(work)).toBeNull();
    expect(studyOf(read(work)).outside!.tickets).toBeUndefined();
  });
});
