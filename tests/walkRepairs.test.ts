import { describe, expect, it } from "vitest";
import nextConfig from "../next.config";
import { readDraft, readDrafts } from "@/lib/business/conversation";
import type { Member } from "@/lib/business/team";
import { handleRead } from "@/lib/business/handler";
import { tableTalks } from "@/lib/transcript/table";
import { addFiles } from "@/live/files";
import { modelOf, needsOf, NO_WORK, readBody, seenWith, studyOf, type Work } from "@/live/business";
import { coverOf } from "@/live/reportText";
import { CODE_HEADER } from "@/lib/live/limits";

// What the walks of PQ-78 found, held by a test (PQ-81). Every name is invented.

const team: Member[] = [{ name: "Craig Dunmore", role: "sales" }, { name: "Ana Silva", role: "service" }];
const file = (name: string, text: string) => new File([text], name);
const work = async (files: File[]): Promise<Work> => ({ ...NO_WORK, description: "We let rooms.", people: team, entries: (await addFiles([], files, team)).entries });

describe("a table of reviews", () => {
  const reviews = "Date,Author,Rating,Text,Reply,Replied by\n2026-01-09,Hope Vance,2,No hot water.,,\n2026-01-17,Mei Chen,5,Lovely.,Thank you.,Ana Silva\n2026-02-02,Kwame Mensah,3,Water was cold.,Sorry.,";

  it("is one conversation for each row, each with its own customer, and none needs a side", async () => {
    const { entries } = await work([file("reviews.csv", reviews)]);
    expect(entries.map(needsOf)).toEqual([null, null, null]);
    expect(entries.map((entry) => [entry.draft!.customer, entry.draft!.ours, entry.draft!.person])).toEqual([["Hope Vance", [], ""], ["Mei Chen", ["Ana Silva"], "Ana Silva"], ["Kwame Mensah", ["Our side"], ""]]);
  });

  it("is told by a column of stars, in ten tables the rule was not written against", () => {
    const rows = (head: string, cells: (i: number) => string) => `${head}\n${[1, 2, 3, 4].map(cells).join("\n")}`;
    const reviewed = ["Rating", "Stars", "Star rating", "Review score", "Bewertung"].map((head) => rows(`Date,Name,${head},Comment`, (i) => `2026-03-0${i},Guest ${i},4,Fine`));
    const not = [
      rows("Date,Name,Comment", (i) => `2026-03-0${i},Guest ${i},Fine`),
      rows("Ticket,Date,Name,Rating,Message", (i) => `${i},2026-03-0${i},Guest ${i},4,Fine`),
      rows("Date,From,Priority,Message", (i) => `2026-03-0${i},Guest ${i},High,Fine`),
      rows("Date,Name,Rating,Message", (i) => `2026-03-0${i},Dana,4,Fine`),
      rows("Time,Speaker,Text", (i) => `10:0${i},Guest ${i},Fine`),
    ];
    expect(reviewed.map((table) => tableTalks(table)!.map((talk) => !!talk.review))).toEqual(reviewed.map(() => [true, true, true, true]));
    expect(not.map((table) => tableTalks(table)!.some((talk) => talk.review))).toEqual(not.map(() => false));
  });
});

describe("whose name a file's name is", () => {
  const chat = (who: string) => `[2026-03-02 10:00] ${who}: The door code failed.\n[2026-03-02 10:05] Ana Silva: Sorry.\n[2026-03-02 10:09] ${who}: Again today.`;
  const call = (who: string) => `${who}: Hello\nCraig Dunmore: Hello\n${who}: The price went up.`;
  const named = (name: string, text: string) => readDraft(name, text, team).customer;

  it("gives way to the speaker for a person's name, a subject or a program's way of naming, in an email or a chat", () => {
    expect([
      named("Parking again - D Haines.txt", chat("Derek Haines")),
      named("late-arrival-okonjo.txt", chat("Will Okonjo")),
      named("colours-and-dark-mode-pugh.txt", chat("Gareth Pugh")),
      named("bank details email - T Wierzbicki.txt", chat("Tom Wierzbicki")),
      named("Damp in Flat 4.txt", chat("Aisha Rahman")),
    ]).toEqual(["Derek Haines", "Will Okonjo", "Gareth Pugh", "Tom Wierzbicki", "Aisha Rahman"]);
  });

  it("stays for a company, and for a call", () => {
    expect([
      named("Bright Smile Dental Group.txt", chat("Kayla Simmons")),
      named("Reed Bakery.txt", chat("Dana Reed")),
      named("Harbour Room Service.txt", call("Jo Hart")),
      named("call with Bramble and Oat 12 May.txt", call("Jo Hart")),
      named("Hollin Candle Co intro - LOST.txt", call("Jo Hart")),
    ]).toEqual(["Bright Smile Dental Group", "Reed Bakery", "Harbour Room", "Bramble and Oat", "Hollin Candle Co"]);
  });

  it("never brings a name of one of ours into the report", () => {
    expect([named("fenwick online_craig_0908.txt", call("Jo Hart")), named("Dunmore - Fenwick.txt", call("Jo Hart"))]).toEqual(["Jo Hart", "Jo Hart"]);
  });
});

describe("what the list leaves out", () => {
  it("keeps the newest of a table that is too long, and the report says what it covers", async () => {
    const rows = Array.from({ length: 70 }, (_, i) => {
      const day = new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10);
      return `T${i},${day} 10:00,Guest ${i},It broke\nT${i},${day} 10:05,Ana Silva,Sorry\nT${i},${day} 10:09,Guest ${i},Still broken`;
    });
    const { entries, leftOut } = await addFiles([], [file("tickets.csv", `ticket,time,author,message\n${rows.join("\n")}`)], team);
    expect([entries.length, leftOut, entries[0].file, entries.at(-1)!.file]).toEqual([60, 10, "tickets.csv, T10", "tickets.csv, T69"]);
    const study = studyOf({ ...NO_WORK, entries, leftOut, unused: 2, people: team, read: Object.fromEntries(entries.map((e) => [e.key, { moments: [], dropped: 0 }])) });
    expect(coverOf(modelOf(study))).toEqual(["The conversations are from 11 January 2026 to 11 March 2026.", "10 conversations did not fit in one report and are not counted. Of a long table the newest are kept.", "2 files or rows could not be used and are not counted."]);
  });
});

describe("a message that nobody answered", () => {
  it("can be read as it is, and only then does the server take one side", async () => {
    const env = { LIVE_MODE: "on", ANTHROPIC_API_KEY: "test-key", ACCESS_CODE: "code-for-tests-only-123456" };
    const one = await work([file("WhatsApp Chat with +44 7700 900418.txt", "[2026-03-02, 10:00] +44 7700 900418: Is my bike ready?")]);
    expect(one.entries.map(needsOf)).toEqual(["one_speaker"]);
    const draft = one.entries[0].draft!;
    const entry = { ...one.entries[0], draft: { ...draft, alone: true, customer: draft.speakers[0] } };
    expect(needsOf(entry)).toBeNull();
    const body = JSON.parse(readBody({ ...one, entries: [entry] }, entry));
    const status = async (value: unknown) =>
      (await handleRead(new Request("http://localhost/api/business/read", { method: "POST", headers: { "Content-Type": "application/json", [CODE_HEADER]: env.ACCESS_CODE }, body: JSON.stringify(value) }), { env, log: () => {}, provider: () => ({ chat: () => Promise.reject(new Error("no call in a test")) }) } as never)).status;
    // Not 400: the request passes the check of its shape and fails only where the AI would be asked.
    expect(await status(body)).not.toBe(400);
    expect(await status({ ...body, conversation: { ...body.conversation, alone: undefined } })).toBe(400);
  });
});

describe("one person", () => {
  it("is never counted out as 1 of the team", () => {
    const study = { team: [...team, { name: "Priya Nair", role: "sales" as const }], conversations: [], moments: [], groups: [], dropped: 0, failed: 0 };
    const conversations = ["c1", "c2"].map((id) => ({ id, type: "sales" as const, date: "", result: "" as const, customer: id, person: "Priya Nair", lines: [] }));
    const moments = ["c1", "c2"].map((conversation) => ({ id: conversation, conversation, kind: "problem" as const, who: "customer" as const, quote: "late", lines: [], summary: "Late.", severity: "high" as const }));
    const problem = { fix: "promise" as const, moments: moments.map((m) => ({ ...m, who: "us" as const })) };
    expect(seenWith({ study: { ...study, conversations }, report: undefined as never, top: [], more: [], byId: new Map() }, problem as never)).toEqual([]);
  });
});

describe("the headers", () => {
  it("forbid framing and sniffing, and load nothing from elsewhere", async () => {
    const [rule] = await nextConfig.headers!();
    const set = new Map(rule.headers.map(({ key, value }) => [key, value]));
    expect([rule.source, set.get("X-Frame-Options"), set.get("X-Content-Type-Options"), set.get("Referrer-Policy"), nextConfig.poweredByHeader]).toEqual(["/:path*", "DENY", "nosniff", "strict-origin-when-cross-origin", false]);
    expect(set.get("Content-Security-Policy")).toMatch(/default-src 'self'.*frame-ancestors 'none'/);
  });
});

describe("a table and its readers", () => {
  it("reads a ticket table as before", () => {
    expect(readDrafts("t.csv", "ticket,time,author,message\n1,2026-03-01 10:00,Dana,Broken\n1,2026-03-01 10:05,Ana Silva,Sorry\n1,2026-03-01 10:09,Dana,Still", team)!.map((d) => [d.customer, d.alone])).toEqual([["Dana", undefined]]);
  });
});
