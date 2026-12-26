import { describe, expect, it } from "vitest";
import { followUp, newSince } from "@/lib/business/followup";
import type { Member } from "@/lib/business/team";
import { modelOf, NO_WORK, needsOf, parseWork, piecesOf, readBody, studyOf, takeMoments, waitingOf, withBusiness, withEntries, type Entry, type Work } from "@/live/business";
import { addFiles, joinParts, lastGrowth, maybeAdded, notTheSame, place, readRecording, removeOne, theSame } from "@/live/files";

// The same chat, saved again (PQ-72). Every person and company is invented.

const team: Member[] = [{ name: "Ana Ruiz", role: "sales" }, { name: "Bo Lund", role: "service" }];
const file = (name: string, text: string) => new File([text], name);

type Said = [day: string, clock: string, who: string, text: string];
const pad = (n: number) => String(n).padStart(2, "0");
/** As WhatsApp writes it: iPhone with seconds and brackets, Android with "AM" and slashes. */
const iphone = (said: Said[]) => said.map(([day, clock, who, text], i) => `[${day.split("-").reverse().join(".")}, ${clock}:${pad(i % 60)}] ${who}: ${text}`).join("\n");
const android = (said: Said[]) =>
  said.map(([day, clock, who, text]) => {
    const [y, m, d] = day.split("-").map(Number);
    const [h, min] = clock.split(":").map(Number);
    return `${m}/${d}/${y % 100}, ${h % 12 || 12}:${pad(min)} ${h < 12 ? "AM" : "PM"} - ${who}: ${text}`;
  }).join("\n");

const MARCH: Said[] = [
  ["2026-03-20", "09:10", "Dana Reed", "Hi, are you open today?"],
  ["2026-03-20", "09:12", "Ana Ruiz", "Yes, until six."],
  ["2026-03-20", "14:05", "Dana Reed", "My oven is still not here after two weeks."],
  ["2026-03-21", "08:30", "Ana Ruiz", "I am sorry, it comes on Monday."],
];
const APRIL: Said[] = [
  ["2026-03-30", "10:00", "Dana Reed", "The oven came with a broken door."],
  ["2026-03-30", "10:20", "Ana Ruiz", "We send a new door this week."],
  ["2026-04-02", "16:45", "Dana Reed", "The new door does not fit."],
];
const both = [...MARCH, ...APRIL];

const read = async (...texts: string[]) => {
  let entries: Entry[] = [];
  for (const [i, text] of texts.entries()) entries = (await addFiles(entries, [file(`chat ${i + 1}.txt`, text)], team)).entries;
  return entries;
};
const shape = (entries: readonly Entry[]) => entries.map((entry) => [needsOf(entry), entry.draft?.turns.length ?? 0]);

describe("a chat that is saved again", () => {
  it("is the same conversation, now longer", async () => {
    const entries = await read(iphone(MARCH), iphone(both));
    expect(shape(entries)).toEqual([[null, 7]]);
    expect(entries[0]).toMatchObject({ key: "c1", file: "chat 1.txt", draft: { date: "2026-03-20", customer: "Dana Reed", messages: 7, ours: ["Ana Ruiz"] } });
    expect(lastGrowth(entries, entries[0])).toEqual({ added: 3, undo: true });
  });

  it("from an iPhone and then from Android, and the other way round", async () => {
    expect(shape(await read(iphone(MARCH), android(both)))).toEqual([[null, 7]]);
    expect(shape(await read(android(MARCH), iphone(both)))).toEqual([[null, 7]]);
    // Days that can mean two: the file that says which settles the other. Alone, it is asked.
    const early = both.map(([, ...rest], i): Said => [`2026-03-0${Math.min(9, i + 1)}`, ...rest]);
    expect((await read(android(early.slice(0, 4)))).map(needsOf)).toEqual(["date"]);
    const [one] = await read(android(early.slice(0, 4)), iphone(early));
    expect([needsOf(one), one.draft!.date, one.draft!.turns.map((turn) => turn.start!.slice(0, 10))]).toEqual([null, "2026-03-01", early.map(([day]) => day)]);
    // The other way round the new file is settled by the one that is there.
    expect(shape(await read(iphone(early.slice(0, 4)), android(early)))).toEqual([[null, 7]]);
  });

  it("the same file twice, and a file that is shorter, are there already and change nothing", async () => {
    for (const second of [iphone(both), android(both), iphone(MARCH), iphone(both.slice(3))]) expect(shape(await read(iphone(both), second))).toEqual([[null, 7], ["twice", 0]]);
  });

  it("two customers with the same first line are two", async () => {
    const other: Said[] = [MARCH[0], ["2026-03-20", "09:12", "Ana Ruiz", "Yes, until six."], ["2026-03-20", "15:00", "x", "Do you sell mixers?"]].map(([day, clock, who, text]) => [day, clock, who === "Ana Ruiz" ? who : "Kit Moss", text] as Said);
    expect(shape(await read(iphone(MARCH), iphone([["2026-03-22", "11:00", "Kit Moss", MARCH[0][3]], ["2026-03-22", "11:01", "Ana Ruiz", "Yes, until six."], ["2026-03-22", "11:05", "Kit Moss", "Do you sell mixers?"]])))).toEqual([[null, 4], [null, 3]]);
    // At the same minute too, it is at most asked and never put together.
    expect((await read(iphone(MARCH), iphone(other)))[1].draft!.turns).toHaveLength(3);
    // One message of ours to two customers makes no chat the same.
    const news = (who: string): Said[] => [["2026-03-20", "09:00", "Ana Ruiz", "We are closed on Friday."], ["2026-03-20", "09:01", "Ana Ruiz", "The shop opens again on Monday."], ["2026-03-20", "09:02", "Ana Ruiz", "Happy holidays!"], ["2026-03-20", "12:00", who, `Thanks, says ${who}.`]];
    expect(shape(await read(iphone(news("Dana Reed")), iphone(news("Kit Moss"))))).toEqual([[null, 4], [null, 4]]);
  });

  it("a message deleted in between keeps the chat together, and what was there stays", async () => {
    const [one, ...rest] = await read(iphone(MARCH), iphone(both.filter((_, i) => i !== 1)));
    expect([rest.length, needsOf(one), one.draft!.turns.map((turn) => turn.text)]).toEqual([0, null, both.map(([, , , text]) => text)]);
    const blank = both.map((said, i): Said => (i === 1 ? [said[0], said[1], said[2], "This message was deleted"] : said));
    expect(shape(await read(iphone(MARCH), iphone(blank)))).toEqual([[null, 7]]);
  });

  it("a newer file that no longer has the start is still the same chat", async () => {
    expect((await read(iphone([...MARCH, APRIL[0]]), iphone(both.slice(2))))[0].draft!.turns.map((turn) => turn.text)).toEqual(both.map(([, , , text]) => text));
  });

  it("a long silence begins a new part, and an old part keeps its corrections", async () => {
    const may: Said[] = [["2026-05-10", "09:00", "Dana Reed", "Can I buy a second oven?"], ["2026-05-10", "09:30", "Ana Ruiz", "Of course."], ["2026-05-11", "10:00", "Dana Reed", "Good, send me the price."]];
    const first = await read(iphone(both));
    const entries = (await addFiles(first.map((entry) => ({ ...entry, draft: { ...entry.draft!, customer: "Reed Bakery" } })), [file("later.txt", iphone([...both, ...may]))], team)).entries;
    expect(entries.map((entry) => [entry.key, entry.chat, entry.draft!.turns.length, entry.draft!.date, entry.draft!.customer])).toEqual([["c1", "c1", 7, "2026-03-20", "Reed Bakery"], ["c2", "c1", 3, "2026-05-10", "Reed Bakery"]]);
    // Added a third time, only the last part grows; then the part that is new can be taken back.
    const more = (await addFiles(entries, [file("even later.txt", iphone([...both, ...may, ["2026-05-12", "08:00", "Ana Ruiz", "It costs 900 pounds."]]))], team)).entries;
    expect(shape(more)).toEqual([[null, 7], [null, 4]]);
    expect(joinParts(more, "c1")).toHaveLength(1);
    const back = notTheSame(entries, "c2");
    expect(back.map((entry) => [entry.key === "c1", entry.draft!.turns.length])).toEqual([[true, 7], [false, 7], [false, 3]]);
  });

  it("a full list loses nothing when a chat grows by another part", async () => {
    const others = Array.from({ length: 59 }, (_, i) => file(`o${i}.txt`, iphone([["2026-01-05", "10:00", `Kit ${String.fromCharCode(65 + (i % 26))}${String.fromCharCode(97 + Math.floor(i / 26))}`, `Do you sell part ${i}?`], ["2026-01-05", "11:00", "Ana Ruiz", `Part ${i} is here.`], ["2026-01-05", "12:00", `Kit ${String.fromCharCode(65 + (i % 26))}${String.fromCharCode(97 + Math.floor(i / 26))}`, `I come for part ${i}.`]])));
    const { entries } = await addFiles([], [file("chat.txt", iphone(MARCH)), ...others], team);
    const late = ["10", "11", "12"].map((h, i): Said => ["2026-06-01", `${h}:00`, i % 2 ? "Ana Ruiz" : "Dana Reed", `Later ${i}.`]);
    const next = (await addFiles(entries, [file("new.txt", iphone([...MARCH, ...late]))], team)).entries;
    expect([entries.length, next.length, next[0].draft!.turns.length, next.at(-1)!.file]).toEqual([60, 60, 7, "o58.txt"]);
  });

  it("asks when a name changed or a message stands between the old ones, and does what the person says", async () => {
    const renamed = both.map(([day, clock, who, text]): Said => [day, clock, who === "Dana Reed" ? "Dana Oven Shop" : who, text]);
    const asked = await read(iphone(MARCH), iphone(renamed));
    expect(shape(asked)).toEqual([[null, 4], ["same", 7]]);
    expect(maybeAdded(asked, asked[1])).toEqual({ file: "chat 1.txt", added: 3 });
    const yes = theSame(asked, "c2", () => false);
    expect([shape(yes), yes[0].draft!.speakers]).toEqual([[[null, 7]], ["Dana Reed", "Ana Ruiz"]]);
    expect(shape(notTheSame(asked, "c2"))).toEqual([[null, 4], [null, 7]]);
    // Without the older one there is nothing to ask.
    expect(shape(removeOne(asked, "c1"))).toEqual([[null, 7]]);

    const gap = await read(iphone(both.filter((_, i) => i !== 2)), iphone(both));
    expect(shape(gap)).toEqual([[null, 6], ["same", 7]]);
    const put = theSame(gap, "c2", () => true);
    expect([put.length, put[0].draft!.turns.map((turn) => turn.text), lastGrowth(put, put[0])]).toEqual([1, both.map(([, , , text]) => text), { added: 1, undo: false }]);
  });

  it("a call and an email that are added twice are counted once", async () => {
    const call = Array.from({ length: 12 }, (_, i) => `${i % 2 ? "Dana Reed" : "Ana Ruiz"}: Sentence number ${i}.`);
    expect(shape(await read(call.join("\n"), call.join("\n")))).toEqual([[null, 12], ["twice", 0]]);
    expect(shape(await read(call.join("\n"), [...call, "Ana Ruiz: One more."].join("\n")))).toEqual([[null, 13]]);
    // The same words with other times in another kind of file.
    const vtt = `WEBVTT\n\n${call.map((row, i) => `00:00:${pad(i * 2)}.000 --> 00:00:${pad(i * 2 + 1)}.000\n${row}`).join("\n\n")}\n`;
    expect(shape(await read(call.join("\n"), vtt))).toEqual([[null, 12], ["twice", 0]]);
    const mail = (rows: string[]) => rows.map((text, i) => `From: ${i % 2 ? "Bo Lund <bo@example.com>" : "Dana Reed <dana@example.com>"}\nTo: x@example.com\nSubject: Oven\nDate: Mon, ${i + 1} Mar 2026 10:21\n\n${text}\n`).join("\n");
    const letters = ["The oven is cold.", "We are sorry.", "When do you come?", "On Friday."];
    expect(shape(await read(mail(letters), mail(letters)))).toEqual([[null, 4], ["twice", 0]]);
    // The same polite opening with the same person is no proof: at most a question.
    expect((await read(call.join("\n"), [...call.slice(0, 4), ...call.slice(4).map((row) => row.replace("Sentence", "Another"))].join("\n")))[1].draft).not.toBeNull();
  });

  it("the question and the growth stay after a reload", async () => {
    const entries = await read(iphone(MARCH), iphone(both.map(([d, c, w, t]): Said => [d, c, w === "Dana Reed" ? "Dana" : w, t])));
    const work = { ...NO_WORK, entries };
    expect(parseWork(JSON.stringify(work))!.entries).toEqual(entries);
    const grown = await read(iphone(MARCH), iphone(both));
    expect(parseWork(JSON.stringify({ ...NO_WORK, entries: grown }))!.entries).toEqual(grown);
  });
});

describe("what was read of a chat that grows", () => {
  const late = { kind: "problem", who: "customer", quote: "My oven is still not here after two weeks.", lines: ["L3"], summary: "Late.", severity: "high" };
  const start = async (): Promise<Work> => {
    const work = withEntries(withBusiness(NO_WORK, { description: "We sell ovens.", people: team }), () => []);
    const { entries } = await addFiles([], [file("chat.txt", iphone(MARCH))], team);
    const added = withEntries(work, () => entries);
    return { ...added, read: { c1: takeMoments(added, entries[0], { dropped: 0, moments: [late] }) }, groups: [] };
  };
  const grownFrom = async (work: Work) => {
    const { entries } = await addFiles(work.entries, [file("chat new.txt", iphone(both))], team, (key) => key in work.read);
    return withEntries(work, () => entries);
  };

  it("stays, and only the new messages are sent, with some before them", async () => {
    const work = await grownFrom(await start());
    expect([Object.keys(work.read), work.groups, waitingOf(work).map((piece) => piece.key)]).toEqual([["c1"], null, ["c1-1"]]);
    const [piece] = waitingOf(work);
    expect([piece.skip, piece.shift]).toEqual([4, 0]);
    expect(JSON.parse(readBody(work, piece)).conversation.id).toBe("c1-1");
    const answer = { dropped: 0, moments: [late, { ...late, quote: "The new door does not fit.", lines: ["L7"], summary: "Wrong door." }] };
    const done: Work = { ...work, read: { ...work.read, "c1-1": takeMoments(work, piece, answer) }, groups: [{ title: "Ovens come late or broken", fix: "offer", momentIds: [], question: "", fact: "" }] };
    // What was read before is not counted a second time.
    expect(done.read["c1-1"].moments.map((m) => [m.conversation, m.lines, m.quote])).toEqual([["c1", ["L7"], "The new door does not fit."]]);
    const ids = Object.values(done.read).flatMap((r) => r.moments.map((m) => m.id));
    const { report, study } = modelOf(studyOf({ ...done, groups: [{ ...done.groups![0], momentIds: ids }] }));
    expect([study.conversations.length, report.customers, report.once[0].moments.length, report.once[0].conversations, report.once[0].firstDate]).toEqual([1, 1, 2, ["c1"], "2026-03-20"]);

    // Fixed between the two: each message counts with its own day.
    const [problem] = report.once;
    expect(followUp(problem, study.conversations, "2026-03-25")).toMatchObject({ before: { customers: 1, conversations: 1 }, after: { customers: 1, conversations: 1 }, state: "raised" });
    expect(followUp({ ...problem, moments: problem.moments.slice(0, 1) }, study.conversations, "2026-03-25")).toMatchObject({ before: { customers: 1 }, after: { customers: 0, conversations: 1 }, state: "too_early" });
    expect(followUp({ ...problem, moments: problem.moments.slice(1) }, study.conversations, "2026-03-25")).toMatchObject({ before: { customers: 0 }, after: { customers: 1 }, state: "raised" });

    // Taken back: what was read before counts again, and nothing is lost.
    const back = withEntries(done, (list) => notTheSame(list, "c1"));
    expect([Object.keys(back.read), waitingOf(back).map((p) => p.key), studyOf(back).conversations.length]).toEqual([["c1"], ["c2"], 1]);
  });

  it("goes far enough back that both sides stand in what is sent", async () => {
    const old: Said[] = [MARCH[0], ...Array.from({ length: 12 }, (_, i): Said => ["2026-03-21", `10:${pad(i)}`, "Ana Ruiz", `Note ${i}.`])];
    const { entries } = await addFiles([], [file("a.txt", iphone(old))], team);
    const more = (await addFiles(entries, [file("b.txt", iphone([...old, ["2026-03-22", "10:00", "Ana Ruiz", "One more note."]]))], team, () => true)).entries;
    const piece = piecesOf(more[0])[1];
    expect([needsOf(more[0]), piece.shift, piece.skip, piece.draft!.speakers.length]).toEqual([null, 0, 13, 2]);
  });

  it("a quote from a long chat's new part names its own line", async () => {
    const long = Array.from({ length: 20 }, (_, i): Said => ["2026-03-21", `10:${pad(i)}`, i % 2 ? "Ana Ruiz" : "Dana Reed", `Message number ${i} of this chat.`]);
    const entries = (await addFiles((await addFiles([], [file("a.txt", iphone(long.slice(0, 15)))], team)).entries, [file("b.txt", iphone(long))], team, () => true)).entries;
    const piece = piecesOf(entries[0])[1];
    expect([piece.shift, piece.skip]).toEqual([9, 6]);
    const work: Work = { ...NO_WORK, people: team, entries };
    const read = takeMoments(work, piece, { dropped: 0, moments: [{ kind: "problem", who: "customer", quote: long[16][3], lines: ["L8"], summary: "x", severity: "low" }] });
    expect(read.moments[0].lines).toEqual(["L17"]);
    expect(studyOf({ ...work, read: { c1: { moments: [], dropped: 0 }, "c1-1": read } }).moments).toHaveLength(1);
  });

  it("a colleague who joins later is on our side and costs no new reading of the old part", async () => {
    const work = await start();
    const { entries } = await addFiles(work.entries, [file("n.txt", iphone([...MARCH, ["2026-03-23", "09:00", "Bo Lund", "This is Bo, I bring it today."]]))], team, (key) => key in work.read);
    const next = withEntries(work, () => entries);
    expect([next.entries[0].draft!.ours, Object.keys(next.read), waitingOf(next).length]).toEqual([["Ana Ruiz", "Bo Lund"], ["c1"], 1]);
  });

  it("a chat that was never read is sent as one", async () => {
    const entries = await read(iphone(MARCH), iphone(both));
    expect(piecesOf(entries[0])).toEqual([entries[0]]);
  });
});

const MAY: Said[] = [["2026-05-10", "09:00", "Dana Reed", "Can I buy a second oven?"], ["2026-05-10", "09:30", "Ana Ruiz", "Of course."], ["2026-05-11", "10:00", "Dana Reed", "Good, send me the price."]];
const mail = (rows: [day: string, who: string, text: string][]) => rows.map(([day, who, text]) => `From: ${who} <x@example.com>\nTo: y@example.com\nSubject: Oven\nDate: ${day} 2026 10:21\n\n${text}\n`).join("\n");
const add = async (entries: Entry[], text: string, read: (key: string) => boolean = () => false) => (await addFiles(entries, [file("newer.txt", text)], team, read)).entries;

describe("the round-checker's cases (PQ-72)", () => {
  it("customers with the same label, or in one table, are never put together without a question", async () => {
    const bot = (who: string, more: Said[] = []): Said[] => [["2026-03-20", "10:00", who, "Hi"], ["2026-03-20", "10:00", "Ana Ruiz", "Hello! Write 1 for orders."], ["2026-03-20", "10:01", who, "1"], ...more];
    const broken = (who: string): Said[] => [["2026-03-20", "10:05", who, "My oven is broken."]];
    for (const [a, b] of [["Customer (Acme)", "Customer (Beta)"], ["Customer", "Customer"]]) expect(shape(await read(iphone(bot(a)), iphone(bot(b, broken(b)))))).toEqual([[null, 3], ["same", 4]].map(([n, k]) => [n === null && a === "Customer" ? "customer" : n, k]));
    const row = (id: number, [day, clock, who, text]: Said) => `${id},${day} ${clock},${who},${text}`;
    const table = ["Ticket,Date,Author,Message", ...bot("Customer").map((said) => row(1, said)), ...bot("Customer", broken("Customer")).map((said) => row(2, said))].join("\n");
    expect((await addFiles([], [file("t.csv", table)], team)).entries.map((entry) => entry.draft!.turns.length)).toEqual([3, 4]);
    const named = ["Ticket,Date,Author,Message", ...MARCH.map((said) => row(1, said)), ...both.map((said) => row(2, said))].join("\n");
    expect((await addFiles([], [file("t.csv", named)], team)).entries.map((entry) => entry.draft!.turns.length)).toEqual([4, 7]);
    // The same polite lines on another day, with the days only in the files' names.
    const polite = "Customer: Hi\nAna Ruiz: How can I help?\nCustomer: Thanks, all good.";
    const two = await addFiles([], [file("2026-03-01 Acme support chat.txt", polite), file("2026-04-01 Beta support chat.txt", polite)], team);
    expect(two.entries.map(needsOf)).toEqual([null, "same"]);
  });

  it("an email thread that grows counts its emails, and each with its own day", async () => {
    const march: [string, string, string][] = [["2 Mar", "Dana Reed", "The oven is cold.\n\nPlease help."], ["3 Mar", "Ana Ruiz", "We are sorry."], ["5 Mar", "Dana Reed", "It works now."]];
    const all: typeof march = [...march, ["10 Apr", "Dana Reed", "The oven is cold again today.\n\nWhen do you come?"], ["10 Apr", "Ana Ruiz", "Tomorrow."]];
    const entries = await read(mail(march), mail(all));
    expect([entries.length, entries[0].draft!.turns.length, entries[0].draft!.messages, lastGrowth(entries, entries[0])]).toEqual([1, 7, 5, { added: 2, undo: true }]);
    expect(notTheSame(entries, "c1")[0].draft!.messages).toBe(3);
    const work: Work = { ...NO_WORK, people: team, entries };
    const done = { ...work, read: { c1: takeMoments(work, entries[0], { dropped: 0, moments: [{ kind: "problem", who: "customer", quote: "The oven is cold again today.", lines: ["L5"], summary: "Cold.", severity: "high" }] }) }, groups: [] };
    const { report, study } = modelOf(studyOf(done));
    expect([report.once[0].firstDate, followUp(report.once[0], study.conversations, "2026-03-20")]).toMatchObject(["2026-04-10", { before: { customers: 0, conversations: 1 }, after: { customers: 1, conversations: 1 }, state: "raised" }]);
  });

  it("the third month is taken back alone", async () => {
    const entries = await read(iphone(MARCH), iphone(both), iphone([...both, ...MAY]));
    expect(shape(entries)).toEqual([[null, 7], [null, 3]]);
    expect(entries.map((entry) => lastGrowth(entries, entry)?.undo)).toEqual([false, true]);
    expect(shape(notTheSame(entries, "c2"))[0]).toEqual([null, 7]);
  });

  it("an edited message stands once, with the words that were read", async () => {
    for (const at of [2, 3]) {
      const edited = both.map((said, i): Said => (i === at ? [said[0], said[1], said[2], "Other words. <This message was edited>"] : said));
      const entries = await read(iphone(MARCH), iphone(edited));
      expect([shape(entries), entries[0].draft!.turns[at].text, lastGrowth(entries, entries[0])!.added]).toEqual([[[null, 7]], both[at][3], 3]);
    }
  });

  it("a correction on the row after the question changes neither the question nor the answer", async () => {
    const call = Array.from({ length: 12 }, (_, i) => `${i % 2 ? "Dana Reed" : "Ana Ruiz"}: Sentence number ${i}.`);
    const other = [...call.slice(0, 10), "Ana Ruiz: Something else.", "Dana Reed: And more."];
    const asked = (await read(call.join("\n"), other.join("\n"))).map((entry) => (entry.key === "c1" ? { ...entry, draft: { ...entry.draft!, customer: "Reed Bakery" } } : entry));
    expect([asked[1].same, maybeAdded(asked, asked[1])!.added]).toEqual(["c1", 2]);
    expect(theSame(asked, "c2", () => false).map((entry) => [entry.draft!.customer, entry.draft!.turns.length])).toEqual([["Reed Bakery", 14]]);
  });

  it("a yes on a divided chat keeps the corrections and the readings of the parts that nothing came into", async () => {
    const parts = (await read(iphone([...both.filter((_, i) => i !== 2), ...MAY]))).map((entry) => (entry.key === "c2" ? { ...entry, draft: { ...entry.draft!, type: "sales" as const, result: "won" as const, customer: "Reed Bakery" } } : entry));
    const asked = await add(parts, iphone([...both, ...MAY]));
    expect(shape(asked)).toEqual([[null, 6], [null, 3], ["same", 10]]);
    const yes = theSame(asked, "c3", () => true);
    expect(yes.map((entry) => [entry.key, entry.draft!.turns.length, entry.draft!.customer, entry.draft!.result])).toEqual([["c1", 7, "Dana Reed", ""], ["c2", 3, "Reed Bakery", "won"]]);
    expect(yes[1]).toBe(asked[1]);
    // The question goes on when only the first part is removed.
    expect(removeOne(asked, "c1").map((entry) => entry.same)).toEqual([undefined, "c2"]);
  });

  it("never more than 60, and a copy of one that is asked about is there twice", async () => {
    const others = Array.from({ length: 59 }, (_, i): Entry => ({ key: `c${i + 100}`, file: `${i}`, draft: null, bad: "empty", checked: false }));
    const full = await add([...(await read(iphone(MARCH))), ...others], iphone(both));
    expect([full.length, lastGrowth(full, full[0])]).toEqual([60, { added: 3, undo: false }]);
    const renamed = iphone(both.map(([d, c, w, t]): Said => [d, c, w === "Dana Reed" ? "Dana" : w, t]));
    expect((await read(iphone(MARCH), renamed, renamed)).map(needsOf)).toEqual([null, "same", "twice"]);
  });

  it("a recording written down again is asked about, and the person can answer", async () => {
    const units = (last: string) => Array.from({ length: 10 }, (_, i) => ({ id: `U${i}`, start: i, end: i + 1, text: i === 9 ? last : `Sentence ${i} here.`, role: i % 2 ? ("customer" as const) : ("interviewer" as const) }));
    const first = place([], await readRecording(units("Goodbye.") as never, "a.mp3", team)).entries;
    expect(place(first, await readRecording(units("Good buy.") as never, "b.mp3", team)).entries.map((entry) => entry.same)).toEqual([undefined, "c1"]);
  });

  it("after the description changed the whole chat is one request again, and a part that failed is said as a part", async () => {
    const entries = await add(await read(iphone(MARCH)), iphone(both), () => false);
    expect(waitingOf({ ...NO_WORK, entries }).map((piece) => piece.key)).toEqual(["c1"]);
    const apart = await add(await read(iphone(MARCH)), iphone(both), () => true);
    const work = { ...NO_WORK, people: team, entries: apart, read: { c1: { moments: [], dropped: 0 } }, failed: ["c1-1"], groups: [] };
    expect([studyOf(work).failed, studyOf(work).partly, studyOf({ ...work, read: {}, failed: ["c1", "c1-1"] }).failed]).toEqual([0, 1, 1]);
  });

  it("a problem's own chat is not among those that did not have it", () => {
    const talks = Array.from({ length: 21 }, (_, i) => ({ id: `${i}`, type: "service" as const, date: "2026-01-02", result: "" as const, customer: `C${i}`, person: "", lines: [] }));
    const seen = (n: number) => newSince({ firstDate: "2026-04-01", conversations: ["0"] }, talks.slice(0, n));
    expect([seen(20), seen(21)]).toEqual([null, "2026-04-01"]);
  });
});
