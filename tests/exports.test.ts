import { describe, expect, it } from "vitest";
import { chooseDays, daysToAsk, joinChat, problemOf, readDraft, readDrafts, spanOf, splitChat, type Draft } from "@/lib/business/conversation";
import type { Member } from "@/lib/business/team";
import { isProgramText } from "@/lib/transcript/chat";
import { pastedNames } from "@/lib/business/team";
import { cellsOf } from "@/lib/transcript/table";
import { businessFor, needsOf, NO_WORK, parseWork, readBody, teamIn, withBusiness, withEntries, withOneOnly, type Entry, type Work } from "@/live/business";
import { addFiles, joinParts, settleDays } from "@/live/files";

// Files as programs save them (PQ-67). Everybody in them is invented.

const team: Member[] = [{ name: "Ana Ruiz", role: "sales" }];
const said = (draft: Draft) => draft.turns.map((turn) => `${turn.speaker}: ${turn.text}`);

const ANDROID = `12/3/26, 10:12 AM - Messages and calls are end-to-end encrypted. No one outside of this chat, not even WhatsApp, can read or listen to them. Tap to learn more.
12/3/26, 10:12 AM - John Smith: hi, is the oven still coming
12/3/26, 10:13 AM - Ana Ruiz: Hello John, yes, on Friday.
12/3/26, 10:14 AM - John Smith: <Media omitted>
12/3/26, 10:14 AM - John Smith: this is the door
it is 80 cm wide
12/3/26, 10:15 AM - John Smith: This message was deleted
12/3/26, 10:16 AM - John Smith: Missed voice call
12/14/26, 9:01 AM - Ana Ruiz: That fits. <This message was edited>
12/14/26, 9:02 AM - John Smith changed their phone number to a new number. Tap to message or add the new number.`;

const IPHONE = `[03.12.26, 10:12:44] John Smith: \u200eMessages and calls are end-to-end encrypted. No one outside of this chat, not even WhatsApp, can read or listen to them.
[03.12.26, 10:12:44] John Smith: hi, is the oven still coming
[03.12.26, 10:13:02] Ana Ruiz: Hello John, yes, on Friday.
\u200e[03.12.26, 10:14:10] John Smith: \u200eimage omitted
[03.12.26, 10:14:30] John Smith: this is the door
[03.12.26, 10:15:30] ~ Ana Ruiz: That fits.`;

const MEET = `Oven for John Smith (2026-03-12 10:00 GMT+1) - Transcript
Attendees
Ana Ruiz, John Smith
Transcript
00:00:00
Ana Ruiz: How long have you had the bakery?
John Smith: Twelve years.
00:05:00
Ana Ruiz: And the oven?
John Smith: Ten.
Transcription ended after 00:07:41
This editable transcript was computer generated and might contain errors. People can also change the text after it was created.`;

describe("WhatsApp", () => {
  it("Android: the date from the lines, the customer from the speaker, and no line of the program is anybody's words", () => {
    const draft = readDraft("WhatsApp Chat with John Smith.txt", ANDROID, team);
    expect(draft).toMatchObject({ date: "2026-12-03", customer: "John Smith", type: "service", ours: ["Ana Ruiz"], person: "Ana Ruiz" });
    expect(said(draft)).toEqual(["John Smith: hi, is the oven still coming", "Ana Ruiz: Hello John, yes, on Friday.", "John Smith: this is the door it is 80 cm wide", "Ana Ruiz: That fits."]);
    expect(problemOf(draft)).toBeNull();
    expect(spanOf(draft)).toEqual({ from: "2026-12-03", to: "2026-12-14" });
  });

  it("iPhone: the same", () => {
    const draft = readDraft("_chat.txt", IPHONE, team);
    expect(draft).toMatchObject({ date: "2026-12-03", customer: "John Smith", type: "service", ours: ["Ana Ruiz"] });
    expect(said(draft)).toEqual(["John Smith: hi, is the oven still coming", "Ana Ruiz: Hello John, yes, on Friday.", "John Smith: this is the door", "Ana Ruiz: That fits."]);
    expect(spanOf(draft)).toBeNull();
  });

  it("asks for the day when it can be read in two ways, and never guesses", () => {
    const chat = (...days: string[]) => readDraft("WhatsApp Chat with John Smith.txt", days.map((day, i) => `${day}, 10:1${i} - ${i % 2 ? "Ana Ruiz" : "John Smith"}: words ${i}`).join("\n"), team);
    const unclear = chat("3/4/26", "4/4/26", "5/4/26");
    expect([unclear.date, daysToAsk(unclear)]).toEqual(["", { written: "3/4/26", day: "2026-04-03", month: "2026-03-04" }]);
    expect(chooseDays(unclear, "day")).toMatchObject({ date: "2026-04-03" });
    expect(spanOf(chooseDays(unclear, "month"))).toEqual({ from: "2026-03-04", to: "2026-05-04" });
    expect(daysToAsk(chooseDays(unclear, "day"))).toBeNull();
    // A number above 12 anywhere decides, in both directions; so does a day that is the same both ways, and a year in front.
    expect(chat("3/4/26", "13/4/26", "14/4/26").date).toBe("2026-04-03");
    expect(chat("3/4/26", "3/14/26", "3/15/26").date).toBe("2026-03-04");
    expect(chat("5/5/26", "5/5/26", "5/5/26").date).toBe("2026-05-05");
    expect(chat("2026-04-03", "2026-04-03", "2026-04-03").date).toBe("2026-04-03");
    // Two days that contradict each other say nothing.
    expect(chat("3/14/26", "14/3/26", "3/3/26").date).toBe("");
    // The file's own name can decide.
    expect(readDraft("2026-03-04 John Smith.txt", "3/4/26, 10:12 - John Smith: hi\n3/4/26, 10:13 - Ana Ruiz: hello\n4/4/26, 10:14 - John Smith: ok", team)).toMatchObject({ date: "2026-03-04", turns: [{ start: "2026-03-04, 10:12" }, {}, { start: "2026-04-04, 10:14" }] });
  });

  it("reads the ways other phones write the day and the time", () => {
    for (const stamp of ["[14/03/26, 9:41:05\u202fAM] ", "14/3/26, 9:41 a.\u00a0m. - ", "14/03/2026 09:41 - ", "14/03/2026 à 09:41 - ", "13.06.18 21.25.15: ", "[2018/06/13, 21:25:15] ", "[14/3/18 1:55:00 p. m.] "]) {
      const draft = readDraft("_chat.txt", `${stamp}Dana: hi\n${stamp}Ana Ruiz: hello\n${stamp}Dana: bye`, team);
      expect(said(draft), stamp).toEqual(["Dana: hi", "Ana Ruiz: hello", "Dana: bye"]);
      expect(draft.date, stamp).toMatch(/^(2026-03-14|2018-06-13|2018-03-14)$/);
    }
  });

  it("knows the program's lines in four languages, and leaves words alone that only resemble them", () => {
    for (const text of ["Nachrichten und Anrufe sind Ende-zu-Ende-verschlüsselt. Niemand außerhalb dieses Chats kann sie lesen.", "<Medien ausgeschlossen>", "Bild weggelassen", "Los mensajes y las llamadas están cifrados de extremo a extremo.", "<Multimedia omitido>", "imagen omitida", "<Médias omis>", "Recording started.", "<attached: 00000012-PHOTO.jpg>", "IMG-20261203-WA0001.jpg (file attached)"]) expect(isProgramText(text), text).toBe(true);
    for (const text of ["You deleted this message by mistake, can you send it again?", "The image omitted the price", "I missed a voice call from you", "the recording started too late", "is this encrypted?"]) expect(isProgramText(text), text).toBe(false);
  });
});

describe("a meeting transcript", () => {
  it("leaves out times on lines of their own and the program's lines, and takes the date from the heading", () => {
    const draft = readDraft("meet transcript.txt", MEET, team);
    expect(said(draft)).toEqual(["Ana Ruiz: How long have you had the bakery?", "John Smith: Twelve years.", "Ana Ruiz: And the oven?", "John Smith: Ten."]);
    expect(draft).toMatchObject({ date: "2026-03-12", customer: "John Smith" });
    expect(readDraft("meet transcript.txt", MEET.replace("2026-03-12", "Mar 12, 2026"), team).date).toBe("2026-03-12");
    expect(readDraft("meet transcript.txt", MEET.replace("2026-03-12", "3/4/2026"), team).date).toBe("");
  });

  it("reads Zoom's saved captions, old and new, and its chat", () => {
    const turns = ["Ana Ruiz: Hello.", "Dana: Hi there.", "Ana Ruiz: Good."];
    expect(said(readDraft("a.txt", "[Ana Ruiz] 13:36:28\nHello.\n\n[Dana] 13:36:30\nHi there.\n\n[Ana Ruiz] 13:36:34\nGood.", team))).toEqual(turns);
    expect(said(readDraft("a.txt", "14:03:10 --> 14:03:12\nAna Ruiz: Hello.\n\n14:03:12 --> 14:03:15\nDana: Hi there.\n\n14:03:15 --> 14:03:16\nAna Ruiz: Good.", team))).toEqual(turns);
    expect(said(readDraft("a.txt", "11:52:16 From Ana Ruiz to Everyone:\n\tHello.\n11:52:20 From Dana to Everyone:\n\tHi there.\n11:52:21 From Ana Ruiz to Everyone:\n\tGood.", team))).toEqual(turns);
  });

  it("keeps a time that somebody said", () => {
    expect(said(readDraft("a.txt", "Ana Ruiz: When?\nJohn Smith: At\n10:30\nAna Ruiz: Good.", team))[1]).toBe("John Smith: At 10:30");
  });

  it("leaves out who came and went, and that it was recorded", () => {
    const text = "Ana Ruiz  0:04\nHello.\nJohn Smith joined the meeting\nAna Ruiz started transcription\nJohn Smith  0:09\nHi. I joined the meeting late.\nAna Ruiz  0:12\nNo problem.\nJohn Smith  0:15\nGood.";
    expect(said(readDraft("a.txt", text, team))).toEqual(["Ana Ruiz: Hello.", "John Smith: Hi. I joined the meeting late.", "Ana Ruiz: No problem.", "John Smith: Good."]);
  });
});

describe("emails copied into one text file", () => {
  it("are read as the page's help says to write them", () => {
    const draft = readDraft("a.txt", "From: Dana\nDate: 14 May 2026\nSubject: Oven\n\nIs it still coming?\n\nFrom: Ana Ruiz\nSubject: Oven\n\nYes, on Friday.\n\nFrom: Dana\nSubject: Oven\n\nThank you.", team);
    expect([said(draft), draft.type, draft.date, problemOf(draft)]).toEqual([["Dana: Is it still coming?", "Ana Ruiz: Yes, on Friday.", "Dana: Thank you."], "service", "2026-05-14", null]);
  });
});

describe("a chat of many months", () => {
  const day = (n: number) => new Date(Date.UTC(2026, 0, n)).toISOString().slice(0, 10);
  const chat = (...days: number[]) => readDraft("a.txt", days.map((n, i) => `${day(n)}, 10:12 - ${i % 2 ? "Ana Ruiz" : "John Smith"}: words ${i}`).join("\n"), team);

  it("is divided after 14 days of silence, each part with its own date, and can be put together again", () => {
    const whole = chat(1, 2, 3, 17, 18, 19);
    const parts = splitChat(whole);
    expect(parts.map((part) => [part.date, part.turns.length, part.messages, part.customer])).toEqual([["2026-01-01", 3, 3, "John Smith"], ["2026-01-17", 3, 3, "John Smith"]]);
    expect(joinChat(parts)).toEqual(whole);
    expect(splitChat(chat(1, 2, 3, 16, 17, 18))).toHaveLength(1);
  });

  it("keeps with the part before it what can't stand alone", () => {
    expect(splitChat(chat(1, 2, 3, 20, 21)).map((part) => part.turns.length)).toEqual([5]);
    expect(splitChat(chat(1, 40, 41, 42, 80, 81, 82)).map((part) => part.turns.length)).toEqual([4, 3]);
  });

  it("is not divided while its days are unclear", () => {
    const unclear = readDraft("a.txt", "3/4/26, 10:12 - John Smith: a\n3/4/26, 10:13 - Ana Ruiz: b\n3/5/26, 10:14 - John Smith: c", team);
    expect(splitChat(unclear)).toEqual([unclear]);
  });
});

describe("a table", () => {
  it("holds a conversation for each ticket, with quotes, marks and line ends inside a cell", () => {
    const table = `Ticket ID,Created at,Author,Message\n7,2026-03-12 10:12,John Smith,"Hello, the ""new"" oven\nis cold"\n8,2026-03-13 09:00,Mia Cole,hi\n7,2026-03-12 10:20,Ana Ruiz,I will look.\n7,2026-03-12 10:21,John Smith,thanks\n`;
    const drafts = readDrafts("tickets.csv", table, team)!;
    expect(drafts.map((draft) => [draft.file, draft.date, draft.customer, draft.type])).toEqual([["tickets.csv, 7", "2026-03-12", "John Smith", "service"], ["tickets.csv, 8", "2026-03-13", "", "service"]]);
    expect(said(drafts[0])).toEqual(['John Smith: Hello, the "new" oven is cold', "Ana Ruiz: I will look.", "John Smith: thanks"]);
    expect(problemOf(drafts[0])).toBeNull();
  });

  it("reads one conversation without that column, other marks between cells, German names, and the newest first", () => {
    const [draft] = readDrafts("export.csv", "Datum;Absender;Nachricht\n14.03.2026 09:00;John Smith;danke\n13.03.2026 09:00;Ana Ruiz;Ja.\n12.03.2026 09:00;John Smith;Ofen?", team)!;
    expect([draft.file, draft.date, said(draft)[0]]).toEqual(["export.csv", "2026-03-12", "John Smith: Ofen?"]);
    expect(readDrafts("export.csv", 'Date,From,Text\n"Mar 12, 2026 09:00",John Smith,a\n"Mar 12, 2026 09:01",Ana Ruiz,b', team)![0].date).toBe("2026-03-12");
    expect(cellsOf("a\tb\n1\t2")).toEqual([["a", "b"], ["1", "2"]]);
  });

  it("without the three columns is refused", () => {
    expect(readDrafts("prices.csv", "product,price\noven,900", team)).toBeNull();
  });
});

/** A .zip made here: one entry stored, or packed. */
async function zip(files: { name: string; text: string }[], packed: boolean): Promise<File> {
  const u16 = (n: number) => [n & 255, n >> 8];
  const u32 = (n: number) => [...u16(n & 0xffff), ...u16(n >>> 16)];
  const body: number[] = [];
  const list: number[] = [];
  for (const { name, text } of files) {
    const raw = new TextEncoder().encode(text);
    const data = packed ? new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream("deflate-raw"))).arrayBuffer()) : raw;
    const head = [...u16(20), ...u16(0), ...u16(packed ? 8 : 0), ...u32(0), ...u32(0), ...u32(data.length), ...u32(raw.length), ...u16(name.length), ...u16(0)];
    const at = body.length;
    body.push(0x50, 0x4b, 3, 4, ...head, ...new TextEncoder().encode(name), ...data);
    list.push(0x50, 0x4b, 1, 2, ...u16(20), ...head, ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(at), ...new TextEncoder().encode(name));
  }
  return new File([new Uint8Array([...body, ...list, 0x50, 0x4b, 5, 6, ...u16(0), ...u16(0), ...u16(files.length), ...u16(files.length), ...u32(list.length), ...u32(body.length), ...u16(0)])], "WhatsApp Chat - John Smith.zip");
}

describe("files that hold more than one thing", () => {
  it("a .zip from an iPhone is read as the chat in it, packed or not, and its photos are left alone", async () => {
    for (const packed of [true, false]) {
      const { entries } = await addFiles([], [await zip([{ name: "_chat.txt", text: IPHONE }, { name: "photo.jpg", text: "x" }, { name: "__MACOSX/._chat.txt", text: "x" }], packed)], team);
      expect(entries.map((entry) => [entry.file, entry.draft?.date, entry.draft?.customer, needsOf(entry)])).toEqual([["WhatsApp Chat - John Smith.txt", "2026-12-03", "John Smith", null]]);
    }
  });

  it("a .zip without text, a damaged one, and one that unpacks to too much say so", async () => {
    const none = await zip([{ name: "photo.jpg", text: "x" }], true);
    const damaged = new File([(await zip([{ name: "a.txt", text: IPHONE }], true)).slice(0, 200)], "a.zip");
    const huge = await zip([{ name: "a.txt", text: "a".repeat(6_000_000) }], true);
    expect((await addFiles([], [none, damaged, huge], team)).entries.map((entry) => entry.bad)).toEqual(["zip", "zip", "too_big"]);
  });

  const long = (first: string) => Array.from({ length: 6 }, (_, i) => `${i < 3 ? first : first.replace("3/", "5/")}, 10:1${i} - ${i % 2 ? "Ana Ruiz" : "John Smith"}: words ${i}`).join("\n");

  it("a chat over months becomes its parts, and one again when the person wants", async () => {
    const { entries } = await addFiles([], [new File([long("3/14/26")], "a.txt")], team);
    expect(entries.map((entry) => [entry.key, entry.chat, entry.draft!.date])).toEqual([["c1", "c1", "2026-03-14"], ["c2", "c1", "2026-05-14"]]);
    const joined = joinParts(entries, "c1");
    expect(joined.map((entry) => [entry.key, entry.chat, entry.draft!.turns.length])).toEqual([["c1", undefined, 6]]);
    // The same file again is the same conversation.
    expect((await addFiles(entries, [new File([long("3/14/26")], "b.txt")], team)).entries.map((entry) => entry.bad)).toEqual([null, null, "twice", "twice"]);
  });

  it("asks for the day first and divides after that", async () => {
    const { entries } = await addFiles([], [new File([long("3/4/26")], "a.txt")], team);
    expect(entries.map(needsOf)).toEqual(["date"]);
    expect(settleDays(entries, "c1", "month").map((entry) => [entry.draft!.date, needsOf(entry)])).toEqual([["2026-03-04", null], ["2026-05-04", null]]);
    // With the day in front it is the 3rd and the 5th of April.
    expect(settleDays(entries, "c1", "day").map((entry) => entry.draft!.date)).toEqual(["2026-04-03"]);
  });

  it("a table fills the list up to its end and says how much was left out", async () => {
    const table = `ticket,time,author,message\n${Array.from({ length: 70 }, (_, i) => `${i},2026-03-12 10:00,Customer ${i},words ${i}\n${i},2026-03-12 10:01,Ana Ruiz,ok ${i}`).join("\n")}`;
    const { entries, leftOut } = await addFiles([], [new File([table], "t.csv"), new File([ANDROID], "a.txt")], team);
    expect([entries.length, leftOut, new Set(entries.map((entry) => entry.key)).size]).toEqual([60, 11, 60]);
    expect((await addFiles([], [new File(["a,b\n1,2"], "t.csv")], team)).entries[0].bad).toBe("table");
  });
});

describe("the team's own list", () => {
  const old = { description: "We sell ovens.\n\nOur team: Sales: Ana Ruiz, Ben Cole. Customer service: Mia Lund.", entries: [], read: {}, failed: [], groups: null };

  it("takes over what was saved in the old form, and the names leave the description", () => {
    const work = parseWork(JSON.stringify(old))!;
    expect(work.description).toBe("We sell ovens.");
    expect(work.people).toEqual([{ name: "Ana Ruiz", role: "sales" }, { name: "Ben Cole", role: "sales" }, { name: "Mia Lund", role: "service" }]);
    expect(parseWork(JSON.stringify(work))).toEqual(work);
    // The report that was made stays as it was.
    expect(parseWork(JSON.stringify({ ...old, groups: [] }))!.groups).toEqual([]);
  });

  it("never sends a name, from the list or from the description", async () => {
    let work = withBusiness(NO_WORK, { description: "We sell ovens. Ana Ruiz repairs them.\nOur team: Tom Berg", people: [{ name: " Ana Ruiz ", role: "sales" }, { name: "", role: "" }, { name: "Mia Lund", role: "service" }] });
    expect(teamIn(work).map((member) => member.name)).toEqual(["Ana Ruiz", "Mia Lund", "Tom Berg"]);
    const { entries } = await addFiles([], [new File([ANDROID], "a.txt")], teamIn(work));
    work = withEntries(work, () => entries);
    expect(readBody(work, work.entries[0])).not.toMatch(/Ruiz|Lund|Berg|John Smith/);
    expect(businessFor(work)).toBe("We sell ovens. [our colleague] repairs them.");
  });

  it("matches the files again when a name changes, and keeps what was read when only the place does", async () => {
    const { entries } = await addFiles([], [new File([ANDROID], "a.txt")], []);
    let work: Work = { ...NO_WORK, description: "We sell ovens.", entries };
    expect(needsOf(work.entries[0])).toBe("no_side");
    work = withBusiness(work, { people: [{ name: "Ana Ruiz", role: "sales" }] });
    expect(needsOf(work.entries[0])).toBeNull();
    work = { ...work, read: { c1: { moments: [], dropped: 0 } } };
    expect(withBusiness(work, { people: [{ name: "Ana Ruiz", role: "service" }, { name: "", role: "" }] }).read).toEqual(work.read);
    expect(withBusiness(work, { people: [{ name: "Ana Ru", role: "service" }] }).read).toEqual({});
  });
});

describe("the round-checker's cases (PQ-67)", () => {
  const UNCLEAR = "3/4/26, 10:12 AM - Dana: hi\n3/4/26, 10:13 AM - Ana Ruiz: hello\n3/4/26, 10:14 AM - Dana: bye";
  const read = (text: string, name = "a.txt") => readDraft(name, text, team);
  const saved = (description: string, more: object = {}) => parseWork(JSON.stringify({ description, entries: [], read: {}, failed: [], groups: null, ...more }))!;

  it("old saved work: the heading goes with the names, and what can't be moved whole stays where it is", () => {
    const listed = saved("We rent.\nOur team:\n- Ana Ruiz\n- Ben Cole\n\nPrices\nWarranty\nRepairs are free.");
    expect([listed.people.map((p) => p.name), listed.description]).toEqual([["Ana Ruiz", "Ben Cole"], "We rent.\n\nPrices\nWarranty\nRepairs are free."]);
    for (const text of ["Our team: Ana Ruiz, Ben Cole. Returns: 30 days, free.", "Our team: Ana Ruiz, ben cole, Jean Pierre de la Fontaine"]) {
      const kept = saved(text);
      expect([kept.description, kept.people, teamIn(kept)[0].name]).toEqual([text, [], "Ana Ruiz"]);
    }
    expect(saved("## Our team\n- **Sales:** Ana Ruiz, Ben Cole\n- **Customer service:** Mia Lund\n\n## Prices\nTen euros.")).toMatchObject({ description: "## Prices\nTen euros.", people: [{ role: "sales" }, { role: "sales" }, { role: "service" }] });
  });

  it("old saved work: a report with a day that can be read in two ways keeps its conversation", async () => {
    const { entries } = await addFiles([], [new File([UNCLEAR], "a.txt")], team);
    expect(needsOf(entries[0])).toBe("date");
    const old = saved("We sell ovens.\nOur team: Ana Ruiz", { entries, read: { c1: { moments: [], dropped: 0 } }, groups: [] });
    expect([needsOf(old.entries[0]), old.groups]).toEqual([null, []]);
  });

  it("parts that are put together are read again, and a chosen day alone reads nothing again", async () => {
    const chat = [1, 2, 3, 4, 5, 6].map((n) => `${n < 4 ? "3" : "5"}/14/26, 10:1${n} - ${n % 2 ? "Dana" : "Ana Ruiz"}: words ${n}`).join("\n");
    const { entries } = await addFiles([], [new File([chat], "a.txt")], team);
    const nothing = { moments: [], dropped: 0 };
    const work: Work = { ...NO_WORK, description: "We sell ovens.", people: [...team], entries, read: { c1: nothing, c2: nothing }, groups: [] };
    const joined = withEntries(work, (list) => joinParts(list, "c1"));
    expect([joined.entries.length, joined.read, joined.groups]).toEqual([1, {}, null]);
    // Added once more it is known, whole or in parts.
    expect((await addFiles(joined.entries, [new File([chat], "b.txt")], team)).entries.map((entry) => entry.bad)).toEqual([null, "twice", "twice"]);
    const unclear = (await addFiles([], [new File([UNCLEAR], "a.txt")], team)).entries.map((entry) => ({ ...entry, undated: true }));
    const settled = withEntries({ ...work, entries: unclear, read: { c1: nothing } }, (list) => settleDays(list, "c1", "day"));
    expect([settled.entries[0].draft!.date, settled.read]).toEqual(["2026-04-03", { c1: nothing }]);
  });

  it("asks with the first day that can mean two, also when the chat is too long as it is", async () => {
    const chat = ["3/3/26", "3/4/26", "3/5/26"].map((day, i) => `${day}, 10:12 - ${i % 2 ? "Ana Ruiz" : "Dana"}: hi`).join("\n");
    expect(daysToAsk(read(chat))).toEqual({ written: "3/4/26", day: "2026-04-03", month: "2026-03-04" });
    const long = Array.from({ length: 700 }, (_, i) => `${i < 350 ? "1/2/26" : "3/4/26"}, 10:12 - ${i % 2 ? "Ana Ruiz" : "Dana"}: ${"word ".repeat(25)}${i}`).join("\n");
    const { entries } = await addFiles([], [new File([long], "a.txt")], team);
    expect(entries.map(needsOf)).toEqual(["date"]);
    expect(settleDays(entries, "c1", "day").map(needsOf)).toEqual([null, null]);
  });

  it("a day and a time inside a message are its words, and above a transcript they make no chat of it", () => {
    const chat = "03.12.26, 10:12 - Dana: These times work:\n04.12.26 10:00 - morning\n05.12.26 14:00 - afternoon\nBut the last visit was a disaster.\n03.12.26, 10:14 - Ana Ruiz: Sorry.";
    expect(said(read(chat))).toEqual(["Dana: These times work: 04.12.26 10:00 - morning 05.12.26 14:00 - afternoon But the last visit was a disaster.", "Ana Ruiz: Sorry."]);
    expect(said(read("2026-03-12 10:00 - Call with Dana Foods\nAna Ruiz: Hi.\nDana: Hello.\nAna Ruiz: Good?\nDana: Yes.\n2026-03-12 10:45 - Result: lost"))).toHaveLength(4);
  });

  it("keeps sentences that only sound like a program's", () => {
    expect(said(read("Dana: I waited for an hour.\nNobody joined the call.\nAna Ruiz: Sorry.\nDana: Fine.\nAna Ruiz: Bye."))[0]).toBe("Dana: I waited for an hour. Nobody joined the call.");
    expect(said(read("3/14/26, 10:12 - Dana: Missed voice call from you, please ring back\n3/14/26, 10:13 - Ana Ruiz: Now?"))).toHaveLength(2);
    expect(said(read("3/14/26, 10:12 - Dana: Missed voice call\n3/14/26, 10:13 - Ana Ruiz: Now?\n3/14/26, 10:14 - Dana: ok"))).toEqual(["Dana: ", "Ana Ruiz: Now?", "Dana: ok"].filter((row) => row !== "Dana: "));
  });

  it("reads a year in front, also in two digits", () => {
    const at = (day: string) => read(`${day} 10:12 - Dana: hi\n${day} 10:13 - Ana Ruiz: hello`).date;
    expect(["26-12-03", "26/03/04", "2026/12/3", "26.12.25"].map(at)).toEqual(["2026-12-03", "2026-03-04", "2026-12-03", "2025-12-26"]);
  });

  it("takes a name with its place beside it, typed or pasted", () => {
    const work = { description: "Ask Ruiz about prices. Our sales team is fast.", people: ["Ana Ruiz (Sales)", "Ben Cole - Sales", "Mia Lund\tCustomer service"].map((name) => ({ name, role: "sales" as const })) };
    expect(teamIn(work).map((p) => p.name)).toEqual(["Ana Ruiz", "Ben Cole", "Mia Lund"]);
    expect(businessFor({ ...NO_WORK, ...work })).toBe("Ask [our colleague] about prices. Our sales team is fast.");
    expect(pastedNames("Ana Ruiz\tSales\nMia Lund, Customer service\nBen Cole, Tom Berg", "")).toEqual([{ name: "Ana Ruiz", role: "sales" }, { name: "Mia Lund", role: "service" }, { name: "Ben Cole", role: "" }, { name: "Tom Berg", role: "" }]);
  });

  it("a table: newest first by the hour too, one way of writing the day for all, and one answer for all", async () => {
    const head = "ticket,time,author,message\n";
    const talk = (id: number, day: string, hours: string[]) => hours.map((hour, i) => `${id},${day} ${hour},${i % 2 ? "Ana Ruiz" : "Dana"},words ${id} ${hour}`).join("\n");
    const drafts = readDrafts("t.csv", `${head}${talk(1, "2026-03-12", ["12:00", "11:00", "10:00"])}`, team)!;
    expect(drafts[0].turns.map((turn) => turn.text)).toEqual(["words 1 10:00", "words 1 11:00", "words 1 12:00"]);
    expect(readDrafts("t.csv", `${head}${talk(2, "3/4/2026", ["10:00", "11:00", "12:00"])}\n${talk(3, "3/14/2026", ["10:00", "11:00", "12:00"])}`, team)!.map((draft) => draft.date)).toEqual(["2026-03-04", "2026-03-14"]);
    const { entries } = await addFiles([], [new File([`${head}${talk(2, "3/4/2026", ["10:00", "11:00", "12:00"])}\n${talk(3, "3/5/2026", ["10:00", "11:00", "12:00"])}`], "t.csv")], team);
    expect(settleDays(entries, "c1", "month").map((entry) => entry.draft!.date)).toEqual(["2026-03-04", "2026-03-05"]);
  });

  it("knows WhatsApp's own file names in Spanish and French", () => {
    for (const name of ["Chat de WhatsApp con Dana Reed.txt", "Discussion WhatsApp avec Dana Reed.txt", "WhatsApp Chat mit Dana Reed.txt"]) expect(readDraft(name, ANDROID, team).customer).toBe("John Smith");
  });
});

describe("what the walk of three owners showed (PQ-69)", () => {
  const people: Member[] = [{ name: "Ana Ruiz", role: "service" }, { name: "Ben Cole", role: "sales" }];
  const call = (us: string) => Array.from({ length: 6 }, (_, i) => `${us}: words ${i}\nDana Reed: more ${i}`).join("\n");

  it("names of meeting programs and subjects of emails are no customers, and a meeting is with somebody", () => {
    const of = (file: string, text = call("Ana Ruiz")) => readDraft(file, text, people).customer;
    expect(of("Meeting started 2026_04_21 14_00 - Notes by Gemini.txt")).toBe("Dana Reed");
    expect(of("Weekly call with Harbor Foods.txt")).toBe("Harbor Foods");
    expect(["Sales call with Harbor Foods - won.txt", "support call with Harbor Foods.txt", "Ticket review Bright Dental.txt"].map((file) => readDraft(file, call("Ben Cole"), people)).map((d) => [d.type, d.result, d.customer])).toEqual([["sales", "won", "Harbor Foods"], ["service", "", "Harbor Foods"], ["service", "", "Bright Dental"]]);
    const mail = (subject: string) => `From: Dana Reed <d@example.org>\nDate: 14 May 2026\nSubject: ${subject}\n\nWhere is it?\n\nFrom: Ana Ruiz <a@example.org>\nDate: 15 May 2026\nSubject: Re: ${subject}\n\nOn its way.`;
    expect(of("Re_ Order 88, where is it_.txt", mail("Order 88, where is it?"))).toBe("Dana Reed");
    expect(of("Harbor Foods.txt", mail("Order 88, where is it?"))).toBe("Harbor Foods");
  });

  it("the place of our person says which kind it is, unless the file's name does", () => {
    expect([readDraft("a.txt", call("Ana Ruiz"), people).type, readDraft("a.txt", call("Ben Cole"), people).type, readDraft("sales a.txt", call("Ana Ruiz"), people).type]).toEqual(["service", "sales", "sales"]);
  });

  it("what stands in front of a meeting stays the customer, and real names are not cut", () => {
    const of = (file: string) => readDraft(file, call("Ben Cole"), people).customer;
    for (const file of ["Bright Dental - meeting with owner.txt", "Harbor Foods - call with Ben.txt", "Harbor Foods - demo with Dana - won.txt"]) expect(of(file)).toMatch(/^(Bright Dental|Harbor Foods)/);
    expect(["Case Review Partners.txt", "Call Review Software won.txt"].map(of)).toEqual(["Case Review Partners", "Call Review Software"]);
    expect(["Meeting started 2026_04_21 14_00 CET - Notes by Gemini.txt", "Harbor Foods - 2026_04_21 14_00 GMT+2 - Notes by Gemini.txt", "IKEA 2026-04-21.txt"].map(of)).toEqual(["Dana Reed", "Harbor Foods", "IKEA"]);
  });

  it("an email's subject is no customer, also with a word for the kind in it, copied, or cut short", () => {
    const of = (file: string, subject: string) => readDraft(file, `From: Dana Reed <d@example.org>\nDate: 14 May 2026\nSubject: ${subject}\n\nWhere is it?\n\nFrom: Ana Ruiz <a@example.org>\nDate: 15 May 2026\nSubject: Re: ${subject}\n\nOn its way.`, people).customer;
    expect([of("Ticket 88 broken chair.txt", "Ticket 88: broken chair"), of("Refund for lessons (2).txt", "Refund for lessons"), of("Gmail - Refund.txt", "Refund"), of("Order 88213 lost.txt", "Order 88213"), of("Where is my new kitchen ta.txt", "Where is my new kitchen table?")]).toEqual(Array(5).fill("Dana Reed"));
  });

  it("won or lost in the name is a sales call, whoever had it", () => {
    expect(readDraft("Harbor Foods won.txt", call("Ana Ruiz"), people)).toMatchObject({ type: "sales", result: "won", customer: "Harbor Foods" });
  });

  it("the kind follows the team's list also when the list comes later, but not what the person chose or what is read already", () => {
    const add = (name: string, us: string, more: object = {}): Entry => ({ key: name, file: name, draft: { ...readDraft(name, call(us), []), ...more }, bad: null, checked: false });
    const typed = add("c.txt", "Ana Ruiz", { type: "sales" as const, guessed: false });
    const before: Work = { ...NO_WORK, entries: [add("a.txt", "Ana Ruiz"), typed, add("sales d.txt", "Ana Ruiz")] };
    const types = (work: Work) => work.entries.map((entry) => entry.draft!.type);
    const listed = withBusiness(before, { people });
    expect(types(listed)).toEqual(["service", "sales", "sales"]);
    const moved = withBusiness(listed, { people: [{ name: "Ana Ruiz", role: "sales" }, people[1]] });
    expect(types(moved)).toEqual(["sales", "sales", "sales"]);
    const read = { ...listed, read: { "a.txt": { moments: [], dropped: 0 } } };
    expect(types(withBusiness(read, { people: [{ name: "Ana Ruiz", role: "sales" }, people[1]] }))).toEqual(["service", "sales", "sales"]);
  });

  it("the day in the name of a Zoom file is read", () => {
    expect(readDraft("GMT20260311-090214_Recording.transcript.vtt", call("Ben Cole"), people)).toMatchObject({ date: "2026-03-11", customer: "Dana Reed" });
  });

  it("knows when one person had all conversations of a kind", () => {
    const talk = (type: "sales" | "service", person: string, ours = 1) => ({ type, person, ours });
    expect(withOneOnly([talk("service", "Ana Ruiz"), talk("service", "ana ruiz"), talk("sales", "Ben Cole")])).toEqual(["service"]);
    expect(withOneOnly([talk("service", "Ana Ruiz"), talk("service", "")])).toEqual([]);
    expect(withOneOnly([talk("service", "Ana Ruiz"), talk("service", "Ben Cole")])).toEqual([]);
    // A colleague spoke in one of them too.
    expect(withOneOnly([talk("service", "Ana Ruiz"), talk("service", "Ana Ruiz", 2)])).toEqual([]);
  });

  it("a contact called Added Value is somebody, and the program's own line is nobody (PQ-70)", () => {
    const lines = ["Added Value Ltd: Hi", "Ana Ruiz: Hello", "Ana Ruiz changed the group name to: Tables", "Added Value Ltd: Where is it?", "Ana Ruiz: Tomorrow"].map((line, i) => `14.05.26, 09:1${i} - ${line}`).join("\n");
    expect(readDraft("_chat.txt", lines, people)).toMatchObject({ speakers: ["Added Value Ltd", "Ana Ruiz"], customer: "Added Value Ltd", messages: 4 });
    expect(readDraft("_chat.txt", lines.replaceAll("Added Value", "Value Added"), people).speakers).toEqual(["Value Added Ltd", "Ana Ruiz"]);
  });
});
