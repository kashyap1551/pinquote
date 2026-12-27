import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { guideOf } from "@/lib/business/guide";
import { buildReport, type Report } from "@/lib/business/report";
import type { Conversation } from "@/lib/business/conversation";
import type { Member } from "@/lib/business/team";
import type { Group, Moment } from "@/lib/business/types";
import { addFiles, settleDays } from "@/live/files";
import { asItIs, canReadAsIs, groupBody, modelOf, needsOf, NO_WORK, parseWork, piecesOf, readBody, studyOf, takeGroups, takeMoments, teamIn, waitingOf, withEntries, type Work } from "@/live/business";
import { copyText, openCopy } from "@/live/copy";
import { NO_NOTES } from "@/live/notes";
import { reportMarkdown, sourceOf } from "@/live/reportText";

// PQ-85: the owner's own points, decided by the owner on 27 December 2026. Every name is invented.

const talk = (id: string, person: string, type: Conversation["type"] = "service", ours = true): Conversation => ({
  id,
  type,
  date: `2026-03-${id.padStart(2, "0")}`,
  result: "",
  customer: `Customer ${id}`,
  person,
  lines: [
    { id: "L1", speaker: `Customer ${id}`, role: "customer", text: `It was late, number ${id}.` },
    ...(ours ? [{ id: "L2", speaker: "", role: "interviewer" as const, text: `Sorry about ${id}.` }] : []),
  ],
});
const late = (id: string, more: Partial<Moment> = {}): Moment => ({ id: `m${id}`, conversation: id, kind: "problem", who: "customer", quote: `It was late, number ${id}.`, lines: ["L1"], summary: "Late.", severity: "high", ...more });
const sorry = (id: string, more: Partial<Moment> = {}): Moment => ({ id: `u${id}`, conversation: id, kind: "weak_answer", who: "us", quote: `Sorry about ${id}.`, lines: ["L2"], summary: "A weak answer.", severity: "medium", ...more });
const group = (title: string, ...ids: string[]): Group => ({ title, fix: "promise", momentIds: ids, question: "", fact: "" });
const titles = (report: Report) => ({ main: report.main.map((p) => p.title), once: report.once.map((p) => p.title), closed: report.onePerson.map((p) => p.title) });
const shown = (report: Report) => [...report.main, ...report.once].flatMap((p) => [...p.moments, ...p.good].map((m) => m.id));

describe("a shop with one person", () => {
  const talks = [talk("1", "Marnie Rusk"), talk("2", "Marnie Rusk"), talk("3", "Marnie Rusk"), talk("4", "", "service", false)];
  const moments = [late("1"), late("2"), sorry("2"), late("4")];
  const groups = [group("Late", "m1", "m2", "u2", "m4")];

  it("keeps the closed line until the owner says who they are", () => {
    expect(titles(buildReport(talks, moments, groups))).toEqual({ main: [], once: [], closed: ["Late"] });
    expect(buildReport(talks, moments, groups).ownerKept).toBe(false);
  });

  it("shows the owner their own points openly, the message nobody answered with them", () => {
    const report = buildReport(talks, moments, groups, "Marnie Rusk");
    expect(titles(report)).toEqual({ main: ["Late"], once: [], closed: [] });
    expect(report.main[0]).toMatchObject({ yours: true, people: 1 });
    expect(shown(report)).toEqual(["m1", "m2", "u2", "m4"]);
    expect(guideOf(report, new Map(talks.map((c) => [c.id, c])))[0]).toMatchObject({ yours: true });
  });

  it("opens them too beside a colleague who was in one conversation only, and shows no line of theirs", () => {
    const tandem = { ...talk("5", "Marnie Rusk"), lines: [...talk("5", "Marnie Rusk").lines, { id: "L3", speaker: "", role: "interviewer" as const, text: "Sorry, not finished." }] };
    const report = buildReport([...talks, tandem], [...moments, late("5"), sorry("5", { person: "Deniz Aydin", quote: "Sorry, not finished.", lines: ["L3"] })], [group("Late", "m1", "m2", "u2", "m4", "m5", "u5")], "Marnie Rusk");
    expect(titles(report)).toEqual({ main: ["Late"], once: [], closed: [] });
    expect(shown(report)).toEqual(["m1", "m2", "u2", "m4", "m5"]);
  });

  it("says nothing of a colleague's point that only an unanswered message could stand beside", () => {
    const report = buildReport([talk("1", "Marnie Rusk"), talk("2", "Deniz Aydin"), talk("3", "", "service", false)], [late("2"), late("3")], [group("Late", "m2", "m3")], "Marnie Rusk");
    expect(titles(report)).toEqual({ main: [], once: [], closed: [] });
  });
});

describe("an owner and one colleague", () => {
  // The same numbers every time, so that a failure can be found again.
  const random = (seed: number) => () => (seed = (seed * 48271) % 2147483647) / 2147483647;

  it("never shows more than the report without the owner does, whoever says they are the owner: 3,000 made-up shops", () => {
    let kept = 0;
    let closed = 0;
    for (let shop = 1; shop <= 3_000; shop++) {
      const next = random(shop * 7919);
      const pick = <T,>(of: readonly T[]) => of[Math.floor(next() * of.length)];
      const talks = Array.from({ length: 2 + Math.floor(next() * 9) }, (_, i) => talk(String(i + 1), pick(["Ana Ruiz", "Ana Ruiz", "Ben Cole", ""]), pick(["sales", "service"]), next() > 0.1));
      // Both of them stand behind two conversations at least.
      if (["ana ruiz", "ben cole"].some((name) => talks.filter((c) => c.person.toLowerCase() === name).length < 2)) continue;
      const moments = talks.flatMap((c) => [late(c.id), ...(c.lines.length > 1 && next() > 0.5 ? [sorry(c.id)] : [])]).filter(() => next() > 0.2);
      const groups = ["A", "B", "C"].map((title) => ({ ...group(title), fix: pick(["promise", "conversation", "offer"] as const), momentIds: [] as string[] }));
      for (const m of moments) if (next() > 0.15) pick(groups).momentIds.push(m.id);
      const made = groups.filter((g) => g.momentIds.length > 0);
      const without = buildReport(talks, moments, made);
      for (const owner of ["Ana Ruiz", "Ben Cole"]) {
        const { ownerKept, ...report } = buildReport(talks, moments, made, owner);
        expect(report, `shop ${shop}, ${owner}`).toEqual((({ ownerKept: _, ...rest }) => rest)(without));
        expect(ownerKept).toBe(without.onePerson.length > 0);
        kept += Number(ownerKept);
      }
      closed += without.onePerson.length;
    }
    // The test means something only when there was something to keep.
    expect(kept).toBeGreaterThan(200);
    expect(closed).toBeGreaterThan(100);
  });

  const talks = [talk("1", "Ana Ruiz"), talk("2", "Ana Ruiz"), talk("3", "Ana Ruiz"), talk("4", "Ben Cole"), talk("5", "Ben Cole"), talk("6", "Ben Cole")];
  const moments = ["1", "2", "3", "4", "5", "6"].map((id) => late(id));
  const two = [group("Ana's habit", "m1", "m2", "m3"), group("Ben's habit", "m4", "m5", "m6")];

  it("keeps both in the line and says why, also when only one of the two has a habit", () => {
    expect(buildReport(talks, moments, two, "Ana Ruiz")).toMatchObject({ ownerKept: true, main: [], once: [] });
    expect(titles(buildReport(talks, moments, two, "Ana Ruiz")).closed).toEqual(["Ana's habit", "Ben's habit"]);
    // Only the owner's: opening it would say that the colleague has none, and keeping it shut says nothing of either.
    expect(titles(buildReport(talks, moments, [two[0]], "Ana Ruiz")).closed).toEqual(["Ana's habit"]);
    expect(titles(buildReport(talks, moments, [two[1]], "Ana Ruiz")).closed).toEqual(["Ben's habit"]);
  });
});

describe("an owner and several colleagues", () => {
  const many = (person: string, from: number, count: number, type: Conversation["type"] = "service") => Array.from({ length: count }, (_, i) => talk(String(from + i), person, type));
  const shop = (ben: number, cem: number, type: Conversation["type"] = "service") => {
    const talks = [...many("Ana Ruiz", 1, 3), ...many("Ben Cole", 4, ben), ...many("Cem Kaya", 4 + ben, cem, type)];
    const ids = (of: string) => talks.filter((c) => c.person === of).map((c) => c.id);
    const groups = ["Ana Ruiz", "Ben Cole"].map((name) => group(`${name}'s habit`, ...ids(name).slice(0, 3).map((id) => `m${id}`)));
    return buildReport(talks, talks.map((c) => late(c.id)), groups, "Ana Ruiz");
  };

  it("opens the owner's only, when what is left could be either colleague's", () => {
    const report = shop(4, 3);
    expect(titles(report)).toMatchObject({ main: ["Ana Ruiz's habit"], closed: ["Ben Cole's habit"] });
    expect(report.ownerKept).toBe(false);
    expect(shown(report).filter((id) => ["m4", "m5", "m6"].includes(id))).toEqual([]);
  });

  it("keeps everything closed when one colleague had far more, or had a kind of conversation alone", () => {
    expect([shop(30, 3).ownerKept, shop(7, 3).ownerKept, shop(3, 2).ownerKept, shop(4, 4, "sales").ownerKept]).toEqual([true, true, true, true]);
    expect([shop(6, 3).ownerKept, shop(3, 3).ownerKept]).toEqual([false, false]);
  });
});

// The bicycle shop of the walks (fixtures/night): its own files, read by the product's code, with the reading written by hand.
describe("the bicycle shop", () => {
  const folder = join("fixtures", "night", "bicycle-workshop");
  const said = JSON.parse(readFileSync(join(folder, "owner.json"), "utf8")) as { description: string; people: [string, "service"][]; problems: { id: string; title: string; fix: string; question: string; fact: string }[]; moments: { quote: string; problem: string; kind: string; who: string; severity: string }[] };
  const flat = (text: string) => text.replace(/\s+/g, " ");

  async function read(owner: string): Promise<Work> {
    const people: Member[] = said.people.map(([name, role]) => ({ name, role, ...(name === owner ? { owner: true } : {}) }));
    const files = readdirSync(join(folder, "conversations")).map((name) => new File([new Uint8Array(readFileSync(join(folder, "conversations", name)))], name));
    let work: Work = { ...NO_WORK, description: said.description, people };
    const { entries } = await addFiles([], files, people);
    work = withEntries(work, () => entries.map((entry) => (canReadAsIs(entry, people) ? asItIs(entry) : needsOf(entry) === "check" ? { ...entry, checked: true } : entry)));
    // "8/3/26" can be two days: the phone writes the month first.
    for (const entry of work.entries) if (needsOf(entry) === "date") work = withEntries(work, (list) => settleDays(list, entry.key, "month"));
    expect(work.entries.map(needsOf).filter(Boolean)).toEqual([]);
    const reads = waitingOf(work).map((piece) => {
      const { conversation } = JSON.parse(readBody(work, piece)) as { conversation: { lines: { text: string }[] } };
      const moments = said.moments.flatMap(({ quote, problem, kind, who, severity }) => {
        const at = conversation.lines.findIndex((line) => flat(line.text).includes(flat(quote)));
        return at < 0 ? [] : [{ kind, who, quote, lines: [`L${at + 1}`], summary: `About ${problem}.`, severity }];
      });
      return [piece.key, takeMoments(work, piece, { dropped: 0, moments })] as const;
    });
    work = { ...work, read: Object.fromEntries(reads) };
    const { moments } = JSON.parse(groupBody(work)) as { moments: { id: string; summary: string }[] };
    return { ...work, groups: takeGroups(work, { groups: said.problems.map(({ id, ...problem }) => ({ ...problem, momentIds: moments.filter((m) => m.summary === `About ${id}.`).map((m) => m.id) })) }) };
  }

  it("has its three problems in the report with quotes, once the owner said who she is", async () => {
    const before = modelOf(studyOf(await read("")));
    expect(before.report.main.map((p) => p.title)).toEqual([]);
    expect(before.report.onePerson).toHaveLength(3);

    const work = await read("Marnie Rusk");
    const model = modelOf(studyOf(work));
    expect(model.report.main.map((p) => p.title).sort()).toEqual(["Bikes not ready on the promised day, with no word sent", "Booking and price messages are left unanswered", "The bill is higher than the price given and nobody asked first"]);
    expect(model.report.main.every((p) => p.yours && p.moments.length >= 3)).toBe(true);
    expect(model.report.onePerson).toEqual([]);
    const ours = model.report.main.flatMap((p) => p.moments).filter((m) => m.who === "us");
    expect(ours.map((m) => sourceOf(model, m).startsWith("You with "))).toEqual(ours.map(() => true));
    // The one line her mechanic wrote is not shown under her points.
    expect(model.report.main.flatMap((p) => p.moments).filter((m) => m.quote.includes("hi its"))).toEqual([]);
    const file = reportMarkdown(model, NO_NOTES, "Your report", "Note.");
    expect(file).toContain("This copy shows your own mistakes.");
    expect(file).toContain("Seen in your own conversations, so this one is yours to change.");
    expect(file).toContain("You said:");
  });

  it("sends the same to the server whether the owner said so or not, and a copy keeps it", async () => {
    const [without, withOwner] = [await read(""), await read("Marnie Rusk")];
    expect(groupBody(withOwner)).toBe(groupBody(without));
    expect(withOwner.entries.flatMap(piecesOf).map((piece) => readBody(withOwner, piece))).toEqual(without.entries.flatMap(piecesOf).map((piece) => readBody(without, piece)));
    expect(teamIn(parseWork(JSON.stringify(withOwner))!).filter((m) => m.owner).map((m) => m.name)).toEqual(["Marnie Rusk"]);
    const opened = openCopy(copyText(withOwner, NO_NOTES));
    expect(typeof opened === "string" ? opened : teamIn(opened.work).filter((m) => m.owner).map((m) => m.name)).toEqual(["Marnie Rusk"]);
  });
});
