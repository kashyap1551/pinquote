import { describe, expect, it } from "vitest";
import nextConfig from "../next.config";
import { readDraft, readDrafts } from "@/lib/business/conversation";
import type { Member } from "@/lib/business/team";
import { handleRead } from "@/lib/business/handler";
import { tableTalks } from "@/lib/transcript/table";
import { addFiles } from "@/live/files";
import { alsoOurs, alikeOf, looksAlike, asItIs, canReadAsIs, choose, fullName, isFirm, numbered, modelOf, needsOf, NO_WORK, readBody, seenWith, studyOf, type Work } from "@/live/business";
import { coverOf, headline } from "@/live/reportText";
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

describe("a long table beside single files", () => {
  it("leaves them their places, whichever is listed first", async () => {
    const rows = Array.from({ length: 70 }, (_, i) => `T${i},2026-01-01 10:00,Guest ${i},It broke\nT${i},2026-01-01 10:05,Ana Silva,Sorry`);
    const threads = ["refund.txt", "reminders.txt", "setting-up.txt"].map((name, i) => file(name, `Dana: Question ${i}?\nAna Silva: Answer ${i}.\nDana: Thanks ${i}.`));
    const { entries, leftOut } = await addFiles([], [file("a.csv", `ticket,time,author,message\n${rows.join("\n")}`), ...threads], team);
    expect([entries.length, leftOut, entries.filter((entry) => entry.file.endsWith(".txt")).length]).toEqual([60, 13, 3]);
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
    expect(seenWith({ study: { ...study, conversations }, report: undefined as never, top: [], more: [], byId: new Map(), yours: new Set() }, problem as never)).toEqual([]);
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

// What the two new people of the second walk found (PQ-83).

describe("a review site's column names", () => {
  it("are understood beside a column of stars, in ten tables", () => {
    const heads = [
      "Review date,Reviewer name,Star rating,Review text,Business reply,Reply date",
      "Date of review,Reviewer,Rating,Review,Response,Response date",
      "Posted on,Customer name,Stars,Comments,Owner response",
      "Submitted,Nickname,Rating,Feedback",
      "Published on,Display name,Review score,Review body",
      "Visit date,Guest name,Rating,Your review",
      "Date,Client,Stars,Content of review",
      "Submitted on,Review author,Star rating,Review comment",
      "Date of visit,Guest,Review rating,Text,Our reply",
      "Published,Author,Rating,Review text",
    ];
    const read = heads.map((head) => tableTalks(`${head}\n${[1, 2, 3].map((i) => `2026-03-0${i},Guest ${i},4,The soup was cold.`).join("\n")}`)?.map((talk) => [talk.turns[0].speaker, talk.turns[0].text, !!talk.review]));
    expect(read).toEqual(heads.map(() => [1, 2, 3].map((i) => [`Guest ${i}`, "The soup was cold.", true])));
  });

  it("changes nothing for a table with no stars", () => {
    expect(tableTalks("Review date,Reviewer name,Review text\n2026-03-01,Ana,Fine")).toBeNull();
  });
});

describe("a name our side writes under", () => {
  const chat = (who: string) => `[2026-03-02 10:00] ${who}: The door code failed.\n[2026-03-02 10:05] Puddlewick Dog Grooming: Sorry.\n[2026-03-02 10:09] ${who}: Again today.`;

  it("is nobody's when it is a firm's: ten firms, ten people", () => {
    const description = "Fernhollow is my stall at the market, me and Ana Silva.";
    const firms = ["Puddlewick Dog Grooming", "Hollow Lane Cycles", "Bright Tooth Clinic", "Mayfield Motors Ltd", "Pip & Sons", "The Corner Shop", "Oak House Hotel", "North Road Garage", "Saltmarsh Reception", "Fernhollow"];
    const people = ["Marnie Rusk", "Craig", "Grace Hall", "Will Cooper", "Rose Baker", "Hope Vance", "Tom Carr", "Joy Centeno", "Art Supple", "Ana Silva"];
    expect([firms.filter((name) => !isFirm(name, description, team)), people.filter((name) => isFirm(name, description, team))]).toEqual([[], []]);
  });

  it("is ticked for every chat that has no side, once it is ticked in one, and counts as no one person", async () => {
    const { entries } = await work([file("WhatsApp Chat with Dana Kay.txt", chat("Dana Kay")), file("WhatsApp Chat with Mo Lind.txt", chat("Mo Lind").replaceAll("2026-03-02", "2026-04-20").replace("The door code failed.", "Is the bill right?").replace("Again today.", "It has gone up."))]);
    expect(entries.map(needsOf)).toEqual(["no_side", "no_side"]);
    const ticked = alsoOurs(entries, choose(entries[0], ["Puddlewick Dog Grooming"], team), team);
    expect(ticked.map((entry) => [needsOf(entry), entry.draft!.ours])).toEqual(ticked.map(() => [null, ["Puddlewick Dog Grooming"]]));
    const study = studyOf({ ...NO_WORK, people: team, entries: ticked, read: Object.fromEntries(ticked.map((e) => [e.key, { moments: [], dropped: 0 }])) });
    expect(study.conversations.map((c) => c.person)).toEqual(["", ""]);
  });
});

describe("short calls and short tickets", () => {
  it("can be read as they are", async () => {
    const { entries } = await work([file("2026-03-02 call Dana Foods.txt", "Craig Dunmore: Hello.\nDana: The oven is late.\nCraig Dunmore: Sorry.\nDana: Third week.")]);
    expect([needsOf(entries[0]), canReadAsIs(entries[0], team), needsOf(asItIs(entries[0]))]).toEqual(["short_call", true, null]);
  });
});

describe("one customer under two spellings", () => {
  it("is one, for ten initials and surnames, and stays two where it could be either", () => {
    const full = ["Gareth Pollinger", "Tom Wierzbicki", "Aisha Rahman", "Hope Vance", "Zoë Hartnoll", "Kwame Mensah", "Siân O'Neill", "Mei Ling-Chen", "Jan Novak", "Ruth Adeyemi", "Sam Cole", "Sue Cole"];
    const short = ["G. Pollinger", "T Wierzbicki", "A. Rahman", "H Vance", "Z. Hartnoll", "K Mensah", "S. O'Neill", "M. Ling-Chen", "J Novak", "R. Adeyemi"];
    expect(short.map((name) => fullName(name, full))).toEqual(full.slice(0, 10));
    expect(["S. Cole", "B. Rahman", "Mr Novak", "GazP", "Pollinger"].map((name) => fullName(name, full))).toEqual(["S. Cole", "B. Rahman", "Mr Novak", "GazP", "Pollinger"]);
  });
});

describe("one of ours whom customers name", () => {
  it("counts as the person it is about, so that the problem is not shown as the business's", async () => {
    const review = (who: string, day: string) => `${day},${who},2,Craig kept looking at his phone.`;
    const { entries } = await work([file("reviews.csv", `Date,Name,Rating,Text\n${review("Dana Kay", "2026-01-02")}\n${review("Mo Lind", "2026-02-03")}\n${review("Jo Hart", "2026-03-04")}`)]);
    const read = Object.fromEntries(entries.map((e) => [e.key, { moments: [{ id: `${e.key}-1`, conversation: e.key, kind: "poor_handling" as const, who: "customer" as const, quote: "kept looking at his phone", lines: ["L1"], summary: "Phone.", severity: "high" as const }], dropped: 0 }]));
    const study = studyOf({ ...NO_WORK, entries, people: team, read });
    expect(study.moments.map((m) => m.person)).toEqual(["Craig Dunmore", "Craig Dunmore", "Craig Dunmore"]);
  });

  it("is found in the rest of a review, and behind \"he\" in a call with another of ours, but not behind a name said in passing", async () => {
    const say = (id: string, kind: "problem", quote: string) => ({ id: `${id}-1`, conversation: id, kind, who: "customer" as const, quote, lines: [] as string[], summary: "Phone.", severity: "high" as const });
    const of = async (name: string, text: string, quote: string, line: string) => {
      const { entries } = await work([file(name, text)]);
      const key = entries[0].key;
      const read = { [key]: { moments: [{ ...say(key, "problem", quote), lines: [line] }], dropped: 0 } };
      return studyOf({ ...NO_WORK, entries: entries.map((e) => (canReadAsIs(e, team) ? asItIs(e) : e)), people: team, read }).moments.map((m) => m.person);
    };
    const call = (said: string) => `Ana Silva: Hello.\nJo Hart: I have lessons with Craig.\nAna Silva: Yes.\nJo Hart: ${said}\n${"Ana Silva: Right.\nJo Hart: Yes.\n".repeat(4)}`;
    expect(await of("reviews.csv", "Date,Name,Rating,Text\n2026-01-02,Dana Kay,2,A phone call in my lesson. That was Craig.\n2026-01-03,Mo Lind,5,Fine.", "A phone call in my lesson.", "L1")).toEqual(["Craig Dunmore"]);
    expect(await of("2026-03-02 call Jo Hart.txt", call("He was texting on the hill."), "He was texting on the hill.", "L4")).toEqual(["Craig Dunmore"]);
    expect(await of("2026-03-02 call Jo Hart.txt", call("The price went up twice."), "The price went up twice.", "L4")).toEqual([undefined]);
    // Two of ours named: "he" is the one said last before the complaint.
    const two = call("He was texting on the hill.").replace("I have lessons with Craig.", "I have lessons with Craig.").replace("Ana Silva: Yes.", "Ana Silva: Yes.") + "Jo Hart: Can I swap to Ana?\n";
    expect(await of("2026-03-02 call Jo Hart.txt", two, "He was texting on the hill.", "L4")).toEqual(["Craig Dunmore"]);
  });
});

describe("customers' names hidden", () => {
  it("are numbers, one for each customer, and the counts stay", () => {
    const conversations = ["Dana Kay", "Mo Lind", "dana kay"].map((customer, i) => ({ id: `c${i}`, type: "service" as const, date: "", result: "" as const, customer, person: "", lines: [{ id: "L1", speaker: customer, role: "customer" as const, text: "Late." }] }));
    const study = { team, conversations, moments: [], groups: [], dropped: 0, failed: 0 };
    const shown = numbered(study).conversations;
    expect(shown.map((c) => [c.customer, c.lines[0].speaker])).toEqual([["Customer 1", "Customer 1"], ["Customer 2", "Customer 2"], ["Customer 1", "Customer 1"]]);
    expect(study.conversations[0].customer).toBe("Dana Kay");
  });
});

describe("a tie at the top", () => {
  it("names no one problem as the most important", () => {
    const problem = (title: string, customers: number) => ({ title, customers: Array(customers).fill("x"), lostCustomers: 0 });
    const model = (top: unknown[]) => ({ top, report: { onePerson: [] } }) as never;
    expect([headline(model([problem("Late", 3), problem("Price", 3)])), headline(model([problem("Late", 4), problem("Price", 3)]))].map((line) => line.split(":")[0])).toEqual(["Among the biggest things", "The most important thing"]);
  });
});

describe("a line left out", () => {
  const say = (lines: string[]) => lines.map((line, i) => `[2026-03-02, 10:${String(i).padStart(2, "0")}] ${line}`).join("\n");
  const first = ["Dana: My card is on file.", "Ana Silva: Noted.", "Dana: The heating is broken.", "Ana Silva: Since when?", "Dana: Since Monday.", "Ana Silva: I see.", "Dana: It is cold."];
  const chat = (more: string[] = []) => file("WhatsApp Chat with Dana.txt", say([...first, ...more]));
  it("is not sent, keeps its place, and stays left out when a newer file is added", async () => {
    const [entry] = (await addFiles([], [chat()], team)).entries;
    const left = { ...entry, draft: { ...entry.draft!, turns: entry.draft!.turns.map((turn, i) => (i === 0 ? { ...turn, left: true } : turn)) } };
    const sent = (of: typeof left) => readBody({ ...NO_WORK, people: team, entries: [of] }, of);
    expect([sent(left).includes("card"), sent(left).includes("[left out]"), sent(left).includes("heating")]).toEqual([false, true, true]);
    const grown = (await addFiles([left], [chat(["Ana Silva: We will come.", "Dana: Good."])], team)).entries;
    expect(grown.flatMap((one) => one.draft!.turns).map((turn) => turn.left ?? false)).toEqual([true, ...Array(8).fill(false)]);
  });
});

describe("two names that may be one customer", () => {
  it("are asked about, and only then", () => {
    const yes = [["GazP", "Gareth Pollinger"], ["JoB", "Joanne Birch"], ["Mike T", "Michael Turner"], ["Sam K", "Samira Khan"], ["DevM", "Devon Marsh"], ["Kat.Rowe", "Kath R"], ["ben_o", "Benedict Okoro"]];
    const no = [["Liz W", "Elizabeth Ward"], ["Jo Hart", "Jo Hill"], ["Priya S", "Paul Stone"], ["Chris", "Christine Moss"], ["Ian McKay", "Ian M"], ["Ana Silva", "Ana Souza"]];
    expect(yes.filter(([a, b]) => !looksAlike(a, b))).toEqual([]);
    expect(no.filter(([a, b]) => looksAlike(a, b))).toEqual([]);
  });
  it("only the short one's row asks", () => {
    const entries = ["GazP", "Gareth Pollinger"].map((customer, i) => ({ key: `c${i}`, draft: { customer } })) as never[];
    expect(entries.map((entry) => alikeOf(entries, entry))).toEqual(["Gareth Pollinger", undefined]);
  });
});
