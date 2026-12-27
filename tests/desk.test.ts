import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { dateIn, linesOf, problemOf, readAll, readDrafts, type Draft } from "@/lib/business/conversation";
import type { Member } from "@/lib/business/team";
import { deskTalks, ownText, plainText, timeOf } from "@/lib/transcript/desk";
import { addFiles, place, readFiles } from "@/live/files";
import { businessFor, needsOf, NO_WORK, parseWork, piecesOf, readBody, withBusiness, withEntries, type Work } from "@/live/business";
import { copyText, openCopy } from "@/live/copy";
import { NO_NOTES } from "@/live/notes";

// PQ-86: files of customer service tools. The files in fixtures/desk are invented.

const DIR = join(process.cwd(), "fixtures/desk");
const file = (name: string) => new File([readFileSync(join(DIR, name))], name);
const FILES = readdirSync(DIR).filter((name) => name !== "README.md");
const team: Member[] = [{ name: "Noor Haddad", role: "service" }];
const drafts = (name: string, members: readonly Member[] = team): Draft[] => readDrafts(name, readFileSync(join(DIR, name), "utf8"), members)!;
const said = (draft: Draft) => draft.turns.map((turn) => `${draft.ours.includes(turn.speaker) ? "us" : "them"}: ${turn.text}`);

/** The work after these files were added, as the browser saves it and reads it again. */
async function added(names: readonly File[], people: Member[] = team): Promise<Work> {
  const start = { ...NO_WORK, description: "We sell lamps by post.", people };
  const { entries } = await addFiles(start.entries, names, people);
  return parseWork(JSON.stringify(withEntries(start, () => entries)))!;
}
/** Every byte that would go to the server for these conversations. */
const sent = (work: Work) => work.entries.flatMap(piecesOf).map((piece) => readBody(work, piece)).join("\n") + businessFor(work);

describe("internal notes (the plan's first rule that has a test)", () => {
  it.each(FILES)("%s: no note is kept, saved in a copy or sent", async (name) => {
    const work = await added([file(name)]);
    const kept = work.entries.filter((entry) => entry.draft);
    expect(kept.length).toBeGreaterThan(0);
    // Every conversation is ready to be read, so what is checked below is all that would be sent.
    expect(kept.map((entry) => needsOf(entry))).toEqual(kept.map(() => null));
    expect(sent(work)).toContain("lines");
    for (const bytes of [sent(work), JSON.stringify(work), copyText(work, NO_NOTES)]) expect(bytes).not.toContain("INTERNAL-NOTE");
  });

  it("every invented file but the table of ticket openings holds a note to leave out", () => {
    for (const name of FILES.filter((name) => name !== "tickets.csv")) expect(readFileSync(join(DIR, name), "utf8")).toContain("INTERNAL-NOTE");
  });

  it("a message is not taken when the file does not say that it is public", () => {
    const one = (message: object) => deskTalks(JSON.stringify({ id: 1, messages: [{ from_agent: false, public: true, stripped_text: "Where is it?" }, { from_agent: true, stripped_text: "INTERNAL-NOTE", ...message }] }))!;
    for (const marked of [{}, { public: false }, { public: "true" }, { public: null }]) {
      const desk = one(marked);
      expect(desk.talks[0].turns.map((turn) => turn.text)).toEqual(["Where is it?"]);
      expect(desk.totals.left.notes).toBe(1);
    }
    const zendesk = deskTalks(JSON.stringify({ ticket: { id: 1, requester_id: 5, comments: [{ author_id: 5, public: true, plain_body: "Broken." }, { author_id: 5, public: "yes", plain_body: "INTERNAL-NOTE" }] } }))!;
    expect(zendesk.totals.left.notes).toBe(1);
  });

  it("of Intercom only a comment is a reply: a new kind of part is not read", () => {
    const desk = deskTalks(JSON.stringify({ id: "1", source: { delivered_as: "customer_initiated", author: { type: "user", id: "c" }, body: "Broken." }, conversation_parts: { conversation_parts: [{ part_type: "side_conversation", author: { type: "admin", id: "a" }, body: "INTERNAL-NOTE" }, { part_type: "note_and_reopen", author: { type: "admin", id: "a" }, body: "INTERNAL-NOTE" }] } }))!;
    expect(desk.talks[0].turns).toHaveLength(1);
    expect(desk.totals.left).toMatchObject({ notes: 1, unknown: 1 });
  });

  it.each([
    ["Private", "true", "false"],
    ["Internal", "yes", "no"],
    ["Public", "false", "true"],
    ["Visibility", "internal", "public"],
    ["Type", "private note", "reply"],
    ["Comment type", "COMMENT", "MESSAGE"],
    ["Privat", "ja", "nein"],
  ])("a table with the column %s leaves its notes out, and a cell it leaves empty", (column, note, open) => {
    const table = `Ticket ID,Date,Author,Message,${column}\n1,2026-03-01 10:00,Ada,Broken,${open}\n1,2026-03-01 11:00,Noor Haddad,INTERNAL-NOTE,${note}\n1,2026-03-01 12:00,Noor Haddad,On its way,${open}\n`;
    const read = readAll("t.csv", table, team)!;
    expect(read.drafts[0].turns.map((turn) => turn.text)).toEqual(["Broken", "On its way"]);
    expect(read.drafts[0].desk?.left.notes).toBe(1);
    expect(read.totals?.unmarked).toBeUndefined();
    const unclear = readAll("t.csv", `${table}1,2026-03-01 13:00,Ada,INTERNAL-NOTE,\n`, team)!;
    if (column !== "Type" && column !== "Comment type") expect(unclear.drafts[0].turns.map((turn) => turn.text)).toEqual(["Broken", "On its way"]);
  });

  it("says so once when a table of tickets marks no note at all", () => {
    expect(readAll("t.csv", "Ticket ID,Date,Author,Message\n1,2026-03-01 10:00,Ada,Broken\n1,2026-03-01 11:00,Noor Haddad,Sorry\n", team)!.totals).toMatchObject({ unmarked: true, tickets: 1 });
    // A column of the notes' own words marks nothing, and its words are not read.
    const read = readAll("t.csv", "Ticket ID,Date,Author,Message,Internal note\n1,2026-03-01 10:00,Ada,Broken,INTERNAL-NOTE\n1,2026-03-01 11:00,Noor Haddad,Sorry,\n", team)!;
    expect(read.drafts[0].turns).toHaveLength(2);
    expect(JSON.stringify(read.drafts)).not.toContain("INTERNAL-NOTE");
  });
});

describe("automatic messages (the plan's second rule that has a test)", () => {
  it.each(FILES)("%s: an automatic message is not an answer", (name) => {
    for (const draft of drafts(name)) expect(draft.turns.map((turn) => turn.text).join(" ")).not.toMatch(/ticket number is|will be closed|get a reply soon|How can we help|got your message|Nachricht erhalten/);
  });

  it("counts them, and a ticket with nothing but one has no answer of ours", () => {
    const [, second] = drafts("zendesk.json");
    expect(second.ours).toEqual([]);
    expect(second.desk?.left.auto).toBe(1);
    expect(second.alone).toBe(true);
    expect(problemOf(second)).toBeNull();
  });
});

describe("what each file gives", () => {
  it("Zendesk: one ticket on each line", () => {
    const [first, second] = drafts("zendesk.json");
    expect(first).toMatchObject({ file: "zendesk.json, 7001", type: "service", date: "2026-03-02", oursBy: "chosen" });
    // No name stands in the file: the customer is the same one in every file that has this number.
    expect(first.customer).toMatch(/^Customer [0-9A-Z]+$/);
    expect(said(first)).toEqual(["them: The glass shade of the lamp arrived cracked. I ordered it for a birthday on Saturday.", "us: I am sorry. A new shade goes out today.", "them: It did not come. The birthday was yesterday."]);
    expect(said(second)).toEqual(["them: Where is my order? The page says sent, but there is no tracking number."]);
  });

  it("Zendesk: with the users beside the tickets, names are read and a second colleague is known", () => {
    const users = { users: [{ id: 501, name: "Ada Moss", role: "end-user" }, { id: 901, name: "Noor Haddad", role: "agent" }, { id: 902, name: "Femi Ade", role: "admin" }] };
    const raw = `${JSON.stringify(users)}\n${JSON.stringify({ ticket: { id: 1, requester_id: 501, comments: [{ author_id: 501, public: true, plain_body: "Broken." }, { author_id: 902, public: true, plain_body: "We look." }, { author_id: 7, public: true, plain_body: "Who am I?" }] } })}`;
    const desk = deskTalks(raw)!;
    expect(desk.talks[0]).toMatchObject({ customer: "Ada Moss", ours: ["Femi Ade"], agent: "Femi Ade" });
    expect(desk.totals.left.unknown).toBe(1);
  });

  it("Freshdesk: the description is the customer's when the ticket came from them, not when it was phoned in", () => {
    const read = readAll("freshdesk.json", readFileSync(join(DIR, "freshdesk.json"), "utf8"), team)!;
    expect(read.drafts.map((draft) => [draft.customer, said(draft)])).toEqual([["Ines Varela", ["them: I was charged twice for one lamp.", "us: We see one payment only. The second is a hold by your bank.", "them: The money is gone from my account, both times."]]]);
    // The second ticket was phoned in: who wrote its words the file does not say.
    expect(read.totals!.left).toMatchObject({ notes: 1, unknown: 1, noCustomer: 1 });
  });

  it("Intercom, HubSpot and Gorgias", () => {
    expect(said(drafts("intercom.json")[0])).toEqual(["them: Does the floor lamp work with a smart plug? Nobody answers the phone.", "us: Yes, it works with any plug."]);
    expect(said(drafts("hubspot.json")[0])).toEqual(["them: The invoice has the wrong company name. Our accounts will not pay it.", "us: I will send a corrected invoice."]);
    expect(said(drafts("gorgias.json")[0])).toEqual(["them: The return label you sent does not work at the post office.", "us: Here is a new label."]);
    for (const name of ["intercom.json", "hubspot.json", "gorgias.json"]) expect(drafts(name)[0]).toMatchObject({ person: "Noor Haddad", ours: ["Noor Haddad"] });
  });

  it("a German table with a row for each message", () => {
    const [first, second] = drafts("messages.csv");
    expect(said(first)).toEqual(["them: Die Lampe flackert, seit dem ersten Tag.", "us: Bitte tauschen Sie die Birne."]);
    expect(first).toMatchObject({ date: "2026-03-14", customer: "Hanne Berg", person: "Noor Haddad" });
    expect(first.desk?.left).toMatchObject({ notes: 1, auto: 1 });
    expect(said(second)).toEqual(["them: The cable is too short."]);
  });

  it("a table with a row for each ticket: only what the customer wrote, and a ticket that was phoned in is left out", () => {
    const read = readAll("tickets.csv", readFileSync(join(DIR, "tickets.csv"), "utf8"), team)!;
    expect(read.drafts.map((draft) => [draft.date, said(draft)])).toEqual([["2026-03-17", ["them: The lamp base scratches my table."]], ["2026-03-18", ["them: I cannot find where to order a spare shade."]]]);
    expect(read.drafts[0].customer).toBe("Lena Ortiz");
    // No name, only an address: neither is shown.
    expect(read.drafts[1].customer).toMatch(/^Customer [0-9A-Z]+$/);
    expect(read.totals).toMatchObject({ perTicket: true, tickets: 2, left: { unknown: 1, noCustomer: 1 } });
    expect(readDrafts("stock.csv", "ID,Product,Description\n1,Lamp,A nice lamp\n", team)).toBeNull();
  });

  it("an address that stands for a name does not make all customers one", () => {
    const table = "Ticket ID,Date,Author,Author type,Message\n1,2026-03-01 10:00,a@example.com,customer,Broken\n2,2026-03-01 10:00,b@example.com,customer,Late\n";
    const names = readDrafts("t.csv", table, team)!.map((draft) => draft.customer);
    expect(new Set(names).size).toBe(2);
    expect(JSON.stringify(readDrafts("t.csv", table, team))).not.toContain("example.com");
  });
});

describe("the words of a message", () => {
  it("takes HTML away and leaves other text as it is", () => {
    expect(plainText('<div><p>Tea &amp; cake&nbsp;&#8364;5</p><style>p{}</style><br>next &unknown; &#99999999;</div>')).toContain("Tea & cake €5");
    expect(plainText("if a < b and c > d")).toBe("if a < b and c > d");
    expect(plainText('<p>one</p><blockquote>old <p>mail</p></blockquote><a href="x">two</a>')).toBe("one\ntwo");
    expect(plainText("<p>kept</p><style>never closed")).toBe("kept\n");
  });

  it("cuts an earlier mail and a signature, not what the customer asks", () => {
    expect(ownText("It broke.\n\nBest regards\nAda Moss\nHead of nothing")).toBe("It broke.");
    expect(ownText("It broke.\nThanks,\nwill you send a new one?")).toBe("It broke. Thanks, will you send a new one?");
    expect(ownText("It broke.\nBest regards\nand one more thing, can you also tell me why nobody has called me back since Monday?")).toContain("nobody has called");
    expect(ownText("It broke.\nSent from my iPhone")).toBe("It broke.");
    expect(ownText("Yes.\n\nFrom: shop@example.com\nSent: Monday\nTo: me\nSubject: x\nOld words")).toBe("Yes.");
    expect(ownText("Ja.\n-----Ursprüngliche Nachricht-----\nalt")).toBe("Ja.");
    expect(ownText("From: the start the lamp hummed.\nStill does.")).toBe("From: the start the lamp hummed. Still does.");
  });

  it("reads a time as ISO or as seconds", () => {
    expect([timeOf("2026-03-02T08:14:00+01:00"), timeOf(1772787600), timeOf("1772787600000"), timeOf("soon"), timeOf(undefined)]).toEqual(["2026-03-02 07:14", "2026-03-06 09:00", "2026-03-06 09:00", "", ""]);
  });
});

describe("the whole file", () => {
  const big = (n: number) =>
    Array.from({ length: n }, (_, i) =>
      JSON.stringify({ ticket: { id: i + 1, requester_id: 1000 + i, assignee_id: 9, comments: [{ author_id: 1000 + i, public: true, plain_body: `Order ${i} is late.`, html_body: `<p>${"x".repeat(1500)}</p>`, created_at: new Date(Date.UTC(2025, 0, 1 + i)).toISOString() }, { author_id: 9, public: true, plain_body: "We are looking.", created_at: new Date(Date.UTC(2025, 0, 1 + i, 9)).toISOString() }] } }),
    ).join("\n");

  it("400 tickets in one file of more than half a megabyte: the newest fill the list and the rest are counted", async () => {
    const raw = big(400);
    expect(raw.length).toBeGreaterThan(500_000);
    const found = await readFiles([new File([raw], "tickets.json")], team);
    expect(found[0].totals).toMatchObject({ tickets: 400, messages: 800 });
    const { entries, leftOut } = place([], found);
    expect([entries.length, leftOut]).toEqual([60, 340]);
    expect(entries.map((entry) => dateIn(entry.draft!.turns[0].start!)).every(Boolean)).toBe(true);
    expect(entries.at(-1)!.file).toBe("tickets.json, 400");
  });

  it("one ticket with much beside its words is not too long for that", async () => {
    const found = await readFiles([new File([big(1).replace("x".repeat(1500), "x".repeat(600_000))], "one.json")], team);
    expect(found[0].bad).toBeNull();
  });

  it("a ticket that was answered since is made longer, not counted a second time", async () => {
    const [ticket, open] = [readFileSync(join(DIR, "zendesk.json"), "utf8"), '"created_at": "2026-03-04T10:00:00Z"}'];
    const first = await addFiles([], [new File([ticket], "march.json")], team);
    const answered = ticket.replace(open, `${open}, {"id": 3, "author_id": 901, "public": true, "plain_body": "It left today.", "created_at": "2026-03-05T10:00:00Z"}`);
    expect(answered).not.toBe(ticket);
    const next = await addFiles(first.entries, [new File([answered], "april.json")], team);
    expect(next.entries.filter((entry) => entry.draft).map((entry) => entry.draft!.turns.length)).toEqual([3, 2]);
  });

  it("the same file again adds nothing", async () => {
    const first = await addFiles([], [file("zendesk.json")], team);
    const again = await addFiles(first.entries, [file("zendesk.json")], team);
    expect(again.entries.filter((entry) => entry.draft)).toHaveLength(2);
    expect(again.entries.slice(2).map((entry) => entry.bad)).toEqual(["twice", "twice"]);
  });

  it("counts a ticket whose comments the export left out", () => {
    const desk = deskTalks(`{"ticket":{"id":1,"requester_id":5}}\n{"ticket":{"id":2,"requester_id":6,"comments":[{"author_id":6,"public":true,"plain_body":"Late."}]}}`)!;
    expect(desk.totals).toMatchObject({ tickets: 1, left: { noCustomer: 1 } });
  });

  it("says what is wrong with a .json file it cannot use", async () => {
    const bad = async (text: string) => (await addFiles([], [new File([text], "x.json")], team)).entries.map((entry) => entry.bad);
    expect(await bad('{"name":"a package"}')).toEqual(["desk"]);
    expect(await bad("not json at all")).toEqual(["desk"]);
    expect(await bad('{"ticket":{"id":1,"comments":[{"author_id":9,"public":false,"plain_body":"INTERNAL-NOTE","body":"x"}]}}')).toEqual(["desk_empty"]);
    const copy = copyText(await added([file("gorgias.json")]), NO_NOTES);
    expect(openCopy(copy)).not.toEqual(expect.any(String));
    expect(await bad(copy)).toEqual(["copy"]);
  });

  it("writes who answered as the team's list does, also when the list is filled in later", async () => {
    const before = await added([file("gorgias.json")], []);
    expect(before.entries[0].draft!.person).toBe("Noor Haddad");
    const full = [{ name: "Noor Haddad-Lind", role: "service" as const }];
    const lower = withBusiness(before, { people: [{ name: "noor haddad", role: "service" }] });
    expect(lower.entries[0].draft!.person).toBe("noor haddad");
    expect(withBusiness(lower, { people: full }).entries[0].draft!.ours).toEqual(["Noor Haddad"]);
  });

  it("keeps the names of our people out of what is sent", async () => {
    const work = await added(FILES.map(file));
    expect(sent(work)).not.toContain("Noor");
    expect(work.entries.flatMap((entry) => (entry.draft ? linesOf(entry.draft).map((line) => line.role) : [])).length).toBeGreaterThan(10);
  });
});
