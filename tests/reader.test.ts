import { describe, expect, it } from "vitest";
import { chooseOurs, conversationOf, customerKey, dateIn, decodeText, linesOf, problemOf, readDraft, repairName } from "@/lib/business/conversation";
import { memberOf, teamOf } from "@/lib/business/team";
import { readBusiness, readConversations, wrongIn, type Item } from "@/lib/day0/rotaplum";
import { readTurns } from "@/lib/transcript/parse";

const business = readBusiness();
const team = teamOf(business);
const items = readConversations(false);
const item = (id: string) => items.find(({ row }) => row.id === id)!;
const draftOf = (id: string) => readDraft(item(id).name, item(id).text, team);

describe("the 20 conversations of round 1", () => {
  it.each(items.map((i) => [i.row.id, i.row.layout, i] as const))("%s (%s) is read right", (_, __, i) => {
    expect(wrongIn(i, business)).toEqual([]);
  });

  // One real file for each layout: the first and the last words, and how many turns.
  it.each([
    ["01", "Name: words", 26, "Dana Whitlock", "Yep, loud and clear. Sorry about the noise, we're between breakfast and lunch.", "You do that. But I'm going to be straight with you, the other company I talked to had an answer for that."],
    ["02", "[time] Name: words", 24, "Ciarán Doyle", "Wet. How's yourself?", "Fair enough. Send it over and I'll sign it."],
    ["03", "time | Name", 22, "Lou Ferrante", "Sure. So let me tell you what we've got going on, we have four stores and", "Then I guess I'll miss it. You've been talking for fifteen minutes and you asked me nothing. I appreciate your time."],
    ["04", "Name   time", 22, "Rob Castellano", "Ski lodge, two restaurants, rental shop. From Thanksgiving to about Easter we're a hundred and ten people. In the summer it's me, my wife and ten others and a dog.", "Okay. Well, call me if it changes."],
    ["05", "Teams .vtt", 20, "Jess Tran", "Yeah, perfect. The ovens are off, so I can actually hear you.", "Yep. Fine. Send it and I'll get my brother to sign, he's the one with the pen."],
    ["07", "Zoom .vtt", 24, "Helen Ashworth", "I'm well, thank you. I've got my finance colleague's questions on a bit of paper, so bear with me.", "Then we have a deal, Marco."],
    ["08", "Name  time with spaces after it", 24, "Wes Hargrove", "Loading a truck. I've got about ten minutes, then I have to shout at someone.", "Sure. Bring an answer."],
    ["09", "Name (Company): words", 22, "Victor Osei (Castellan Security)", "I look after everything that nobody else wants to look after, and the schedule is one of them.", "Thank you, Aisha. That was a good call."],
    ["11", "Speaker 1: words", 25, "Speaker 2", "Yes, hello.", "Fine. I have the list here. Where do I send it?"],
    ["12", "**Name:** words", 22, "Nadia Brooks", "Thanks. So we have a bit of a specific situation with", "No, that's fine. Bye."],
    ["14", "an email thread", 17, "Noor Haddad", "Hi,", "Noor"],
    ["15", "[time] Name: words in a chat", 14, "Kayla Simmons", "hi! quick one", "nope. thank you!!"],
  ])("%s, %s", (id, _, turns, customer, first, last) => {
    const draft = draftOf(id);
    const theirs = draft.turns.filter((turn) => turn.speaker === customer);
    expect([draft.turns.length, theirs[0].text, theirs[theirs.length - 1].text]).toEqual([turns, first, last]);
  });

  it("counts emails, not paragraphs, and leaves headers and the lines between them out", () => {
    const draft = draftOf("14");
    expect(draft.messages).toBe(5);
    expect(draft.turns.map((turn) => turn.text).join(" ")).not.toMatch(/Subject:|example\.org|----/);
  });
});

// The same 20 conversations, changed the way files are changed by programs and people. What is said, and by whom, must stay the same.
const upper = (text: string, name: string) => text.split(name).join(name.toUpperCase());
const VARIATIONS: Record<string, (i: Item) => string | null> = {
  "Windows line ends": ({ text }) => text.replace(/\n/g, "\r\n"),
  "a byte order mark": ({ text }) => `\uFEFF${text}`,
  "old Mac line ends": ({ text }) => text.replace(/\n/g, "\r"),
  "spaces at the end of lines": ({ text }) => text.replace(/\n/g, "  \n"),
  "spaces at the start of lines": ({ text }) => text.replace(/^(?=.)/gm, "   "),
  "more empty lines": ({ text }) => text.replace(/\n\n/g, "\n\n\n\n"),
  "no empty lines": ({ text, row }) => (row.layout === "email" ? null : text.replace(/\n{2,}/g, "\n")),
  "an empty line after every line": ({ text, row }) => (/vtt|email/.test(row.layout) ? null : text.replace(/\n/g, "\n\n")),
  "empty lines at the start": ({ text }) => `\n\n${text}`,
  "a title and a date above it": ({ text, row }) => (row.layout.endsWith("vtt") ? null : `Weekly call\nDate: 2026-09-03\n\n${text}`),
  "times with hours": ({ text, row }) => (/gong|teams$|zoom$|otter/.test(row.layout) ? text.replace(/(^|\s)(\d):(\d{2})(?=\s|$)/gm, "$10$2:$3").replace(/(^| )(\d{2}):(\d{2})(?= \||\s*$)/gm, "$100:$2:$3") : null),
  "times in round brackets": ({ text, row }) => (/fireflies|chat/.test(row.layout) ? text.replace(/^\[([\d:]+)\]/gm, "($1)") : null),
  "times without brackets": ({ text, row }) => (/fireflies|chat/.test(row.layout) ? text.replace(/^\[([\d:]+)\]/gm, "$1") : null),
  "times of day with AM": ({ text, row }) => (row.layout === "chat" ? text.replace(/^\[([\d:]+)\]/gm, "[$1 AM]") : null),
  "a day before the time": ({ text, row }) => (row.layout === "chat" ? text.replace(/^\[([\d:]+)\]/gm, "[28/09/2026, $1]") : null),
  "a time in front of every line": ({ text, row }) => (/^(zoom|brackets|speaker)$/.test(row.layout) ? text.replace(/^(?=\S)/gm, "[00:01:05] ") : null),
  "a time after every name": ({ text, row }) => (/^(zoom|brackets|speaker)$/.test(row.layout) ? text.replace(/^([^:\n]+):/gm, "$1 (0:12):") : null),
  "a dash between time and name": ({ text, row }) => (row.layout === "gong" ? text.replace(/ \| /g, " - ") : null),
  "a tab between name and time": ({ text, row }) => (/teams$|otter/.test(row.layout) ? text.replace(/ {2,}(?=\d+:)/g, "\t") : null),
  "names in bold": ({ text, row }) => (/^(zoom|brackets|speaker)$/.test(row.layout) ? text.replace(/^([^:\n]+):/gm, "**$1**:") : null),
  "as .srt": ({ text, row }) => (row.layout === "zoomvtt" ? text.replace(/^WEBVTT\n+/, "").replace(/(\d)\.(\d{3})/g, "$1,$2") : null),
  "voice tags without an end": ({ text, row }) => (row.layout === "teamsvtt" ? text.replace(/<\/v>/g, "") : null),
  "no space after the colon's name": ({ text, row }) => (/^(zoom|brackets)$/.test(row.layout) ? text.replace(/^([^:\n]+): /gm, "$1 : ") : null),
  "our name in capitals": ({ text, row }) => (row.layout === "speaker" ? null : upper(text, row.speaker)),
  "direction marks": ({ text }) => text.replace(/^(?=\S)/gm, "\u200e"),
  "a last line without an end": ({ text }) => text.replace(/\s+$/, ""),
};

const spoken = (text: string) => readTurns(text).turns.map(({ speaker, text: words }) => `${speaker.toLowerCase()}: ${words.toLowerCase()}`);

describe("variations of round 1", () => {
  const made = Object.entries(VARIATIONS).flatMap(([name, change]) => items.flatMap((i) => (change(i) === null ? [] : [{ name, i, text: change(i)! }])));

  it(`${made.length} of them are read as the file they came from`, () => {
    expect(made.length).toBeGreaterThanOrEqual(300);
    const broken = made.filter(({ i, text }) => wrongIn({ ...i, text }, business).length > 0 || spoken(text).join("\n") !== spoken(i.text).join("\n"));
    expect(broken.map(({ name, i }) => `${name}: ${i.row.id}`)).toEqual([]);
  });

  // Accents in every name, and a sentence with a colon in it, in every layout: three more for each file.
  it("names with accents, a sentence with a colon, and a time inside a sentence", () => {
    const broken: string[] = [];
    for (const i of items) {
      const other = draftOf(i.row.id).speakers.find((speaker) => !speaker.startsWith(i.row.speaker))!.replace(/ \(.*/, "");
      const accented = i.text.split(other).join("Zoë Müller-Çelik");
      if (/speaker/.test(i.row.layout) ? false : !spoken(accented).some((turn) => turn.startsWith("zoë müller-çelik"))) broken.push(`accent ${i.row.id}`);
      const last = readTurns(i.text).turns.at(-1)!;
      for (const sentence of ["The thing is: we open at 5:30 every day.", "One more thing: call me at 17:45"]) {
        const text = i.row.layout === "teamsvtt" ? i.text.replace(/<\/v>\s*$/, ` ${sentence}</v>\n`) : `${i.text.trimEnd()}\n${sentence}\n`;
        const { turns } = readTurns(text);
        if (turns.at(-1)!.speaker !== last.speaker || !turns.at(-1)!.text.endsWith(sentence)) broken.push(`${sentence} ${i.row.id}`);
      }
    }
    expect(broken).toEqual([]);
  });
});

describe("who is on our side", () => {
  const call = (us: string, them: string) => Array.from({ length: 6 }, () => `${us}: Hello there.\n${them}: Good morning.`).join("\n");

  it("reads the team from a line, from a list and with roles", () => {
    expect(teamOf("We sell bread.\n\nOur team: Ana Silva, Bo Li and Cem Kaya (sales)\n\nWe open at 8.").map((m) => m.name)).toEqual(["Ana Silva", "Bo Li", "Cem Kaya"]);
    expect(teamOf("# Team\n- Ana Silva - sales\n- Bo Li – customer service\n# Prices\nBasic: 3, Plus: 5")).toEqual([
      { name: "Ana Silva", role: "sales" },
      { name: "Bo Li", role: "service" },
    ]);
    expect(teamOf("## Facts our team should know\n- **Payroll:** A file, Uploaded")).toEqual([]);
    expect(teamOf("")).toEqual([]);
  });

  it("asks when no name matches, when all match, and marks a first name for checking", () => {
    expect(readDraft("a.txt", call("Speaker 1", "Speaker 2"), team)).toMatchObject({ oursBy: "none", ours: [], customer: "" });
    expect(problemOf(readDraft("a.txt", call("Speaker 1", "Speaker 2"), team))).toBe("no_side");
    // A customer with the name of one of our people.
    expect(readDraft("a.txt", call("Tom Keller", "Grace"), team)).toMatchObject({ oursBy: "full", ours: ["Tom Keller"], customer: "Grace" });
    expect(readDraft("a.txt", call("Tom Keller", "Grace Okafor"), team).oursBy).toBe("none");
    expect(readDraft("a.txt", call("Grace", "Dana"), team)).toMatchObject({ oursBy: "first", ours: ["Grace"], person: "Grace Okafor" });
    expect(memberOf("Zoe", [{ name: "Zoë Kahn", role: "" }, { name: "Zoe Lund", role: "" }])).toBeNull();
  });

  it("keeps a person unknown behind a label until somebody says who it is", () => {
    const draft = readDraft("a.txt", call("Speaker 1", "Speaker 2"), team);
    expect(chooseOurs(draft, ["Speaker 1"], team)).toMatchObject({ person: "", oursBy: "chosen", customer: "" });
    expect(chooseOurs(draft, ["Speaker 1"], team, "Tom Keller").person).toBe("Tom Keller");
  });

  it("takes everybody else for the customer, as one company", () => {
    const text = `${call("Tom Keller", "Ana (Lakeside, Ltd)")}\nBen (Lakeside, Ltd): And me.\nCaro (Lakeside, Ltd): Me too.`;
    const draft = readDraft("call.txt", text, team);
    expect(draft.customer).toBe("Lakeside, Ltd");
    expect(linesOf(draft).filter((line) => line.role === "customer")).toHaveLength(8);
    expect(conversationOf(draft, "1").customer).toBe("Lakeside, Ltd");
    expect(customerKey("Smoke & Barrel")).toBe(customerKey("smoke and  Barrel"));
  });
});

// Found by the round-checker: files that were taken with the words on the wrong side, and nobody was told.
describe("whose words they are, in harder files", () => {
  const us = "Aisha Rahman";
  const lines = (them: string, middle = "") => `${us}: Hello, how are you?\n${them}: Fine, thanks.\n`.repeat(3) + middle + `${us}: Good.\n${them}: Bye.\n`;
  const who = (text: string) => [...new Set(readTurns(text).turns.map((turn) => turn.speaker))];

  it("a caller shown by a number, a role in small letters, a job after a comma", () => {
    expect(who(lines("+1 555 010 0199"))).toEqual([us, "+1 555 010 0199"]);
    expect(linesOf(readDraft("a.txt", lines("+1 555 010 0199"), team))[1].speaker).toBe("[phone removed]");
    expect(who(lines("Head of kitchen"))).toEqual([us, "Head of kitchen"]);
    expect(who("Customer service agent: Hi.\nDana: Hello?\nCustomer service agent: Yes.")).toEqual(["Customer service agent", "Dana"]);
    expect(who(lines("x").replace(/^(.*?): /gm, "$1   0:05\n").replace(/^x /gm, "Dana Whitlock, GM "))).toEqual([us, "Dana Whitlock, GM"]);
  });

  it("a price list and a day with a time are not people", () => {
    expect(who(lines("Dana Whitlock", `${us}: We have two plans.\nBasic: three dollars\nPlus: five dollars\n`))).toEqual([us, "Dana Whitlock", "Basic", "Plus"]);
    // They may be people, so they stay apart and the person is asked.
    expect(readDraft("a.txt", lines("Dana Whitlock", `${us}: We have two plans.\nBasic: three dollars\nPlus: five dollars\n`), team).check).toEqual(["Basic", "Plus"]);
    const below = `${us}   0:01\nWhen?\n\nRob Castellano   0:05\nWe open at\nMonday 9:30\nas always.\n\n${`${us}   0:09\nAh.\n\nRob Castellano   0:12\nYes.\n\n`.repeat(3)}`;
    expect(who(below)).toEqual([us, "Rob Castellano"]);
    expect(readTurns(below).turns[1].text).toBe("We open at Monday 9:30 as always.");
  });

  it("two voices in one cue, and one From: line in a call", () => {
    expect(readTurns("WEBVTT\n\n00:00:01.000 --> 00:00:03.000\n<v Aisha Rahman>So?</v> <v Dana>No.</v>\n").turns.map((t) => [t.speaker, t.text])).toEqual([[us, "So?"], ["Dana", "No."]]);
    expect(who(lines("Dana", "From: sales\nSubject: x\n"))).toContain("Dana");
    expect(readTurns("10:02:11 From Dana Whitlock to Everyone: hi").turns[0]).toMatchObject({ speaker: "Dana Whitlock", text: "hi", start: "10:02:11" });
  });

  it("a colleague shown by a first name is to be checked", () => {
    expect(readDraft("a.txt", lines("Dana", "Tom: I can help.\n"), team)).toMatchObject({ ours: [us], check: ["Tom"] });
    expect(readDraft("a.txt", lines("Dana"), team).check).toEqual([]);
  });

  it("a third person who speaks once keeps their words, and is asked about", () => {
    const once = (label: string) => `${lines("Dana Whitlock")}${us}: So shall we sign?\n${label}: No. I am cancelling.\n`;
    for (const label of ["Rob", "Rob Whitlock", "Rob Whitlock, owner"]) {
      expect(readTurns(once(label)).turns.at(-1), label).toMatchObject({ speaker: label, text: "No. I am cancelling." });
      expect(readDraft("a.txt", once(label), team).check, label).toEqual([label]);
    }
    const timed = once("Rob").replace(/^(?!Rob)/gm, "[0:12] ");
    expect(who(timed)).toContain("Rob");
    const cue = "WEBVTT\n\n00:00:01.000 --> 00:00:03.000\nAisha Rahman: So?\nDana: No, I am leaving.\n";
    expect(readTurns(cue).turns.map((t) => t.speaker)).toEqual([us, "Dana"]);
  });

  it("a name like one of ours is asked about", () => {
    for (const label of ["Aisha R.", "A. Rahman", "Aisha from Rotaplum"]) expect(readDraft("a.txt", `${lines("Dana")}${label}: Me too.\n${label}: Yes.\n`, team).check, label).toEqual([label]);
  });

  it("a whole name of ours in the other order, or with the company behind it, is ours (PQ-76)", () => {
    for (const label of ["Rahman, Aisha", "Aisha Rahman - Rotaplum"]) expect(readDraft("a.txt", lines("Dana").replaceAll("Aisha Rahman", label), team), label).toMatchObject({ ours: [label], person: "Aisha Rahman", check: [] });
  });

  it("a call with clock times stays a call", () => {
    const timed = (t: string) => `[${t}] Aisha Rahman: Hello.\n[${t}] Dana: Hi.\n[${t}] Aisha Rahman: Bye.`;
    for (const start of ["01:05", "10:02:11", "0:04"]) expect(problemOf(readDraft("a.txt", timed(start), team)), start).toBe("short_call");
    for (const start of ["09:12", "28/09/2026, 09:12:33", "1:05 PM"]) expect(problemOf(readDraft("a.txt", timed(start), team)), start).toBeNull();
  });

  it("an email's date is the day written in it", () => {
    const mail = (date: string) => `From: Dana <d@example.org>\nTo: Aisha Rahman\nDate: ${date}\n\nHi\n`;
    const dates = ["Mon, 28 Sep 2026 00:30:00 +0200", "September 28, 2026 11:59 PM", "03/04/2026 10:00", "2026-09-28"].map((date) => readDraft("a.txt", mail(date), team).date);
    expect(dates).toEqual(["2026-09-28", "2026-09-28", "", "2026-09-28"]);
  });
});

describe("what is refused, and why", () => {
  const chat = "[09:12] Dana: hi, is anyone there\n[09:13] Tom Keller: Yes, hello.\n[09:14] Dana: ok thanks";
  it("a chat and an email need 3 messages, a call 10 turns", () => {
    expect(problemOf(readDraft("a.txt", chat, team))).toBeNull();
    expect(problemOf(readDraft("a.txt", chat.split("\n").slice(0, 2).join("\n"), team))).toBe("short_chat");
    expect(problemOf(readDraft("sales a.txt", chat.replace(/\[09:/g, "[00:"), team))).toBe("short_call");
  });

  it("no names, one name", () => {
    expect(problemOf(readDraft("a.txt", "just some words", team))).toBe("no_speakers");
    expect(problemOf(readDraft("a.txt", "Dana: hello\nDana: hello?", team))).toBe("one_speaker");
    expect(problemOf(readDraft("a.srt", "1\n00:00:01,000 --> 00:00:02,000\nno names here", team))).toBe("no_speakers");
  });

  it("files that are not text", () => {
    expect(decodeText(new Uint8Array())).toBe("empty");
    expect(decodeText(new TextEncoder().encode(" \n "))).toBe("empty");
    expect(decodeText(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46]))).toBe("not_text");
    expect(decodeText(new Uint8Array([0xff, 0xfe, 0x48, 0, 0x69, 0]))).toEqual({ text: "Hi" });
    expect(decodeText(new Uint8Array([0x43, 0x61, 0x66, 0xe9]))).toEqual({ text: "Café" });
  });
});

describe("the file's name", () => {
  it("says the date, the type, the result and the customer, and nothing when it is a program's own name", () => {
    expect(readDraft("2026-03-04 sales Lost Lake Lodge won.txt", "", team)).toMatchObject({ date: "2026-03-04", type: "sales", customer: "Lost Lake Lodge", result: "won" });
    expect(readDraft("GMT20260304-101500_Recording.transcript.vtt", "", team).customer).toBe("");
    expect(dateIn("31.02.2026")).toBe("");
    expect(dateIn("4.3.2026")).toBe("2026-03-04");
    expect(repairName("caf├⌐")).toBe("café");
    expect(repairName("café ─ menu")).toBe("café ─ menu");
  });
});
