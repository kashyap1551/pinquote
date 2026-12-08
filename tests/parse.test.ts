import { describe, expect, it } from "vitest";
import { defaultCustomerWarning, detectFormat, parseTranscript, UnknownSpeakerError } from "@/lib/transcript/parse";

const TEXT = `Invented for testing. No real person or company.

Date: 2026-11-02
Sam (Billow PM): Thanks for joining.
Maya: Happy to.
Sam (Billow PM): How is the app?
Maya: Mostly fine.
It is the receipts that bother me.
Maya: One more thing: the export.
`;

describe("plain text", () => {
  const call = parseTranscript(TEXT, { customer: "maya" });

  it("numbers each turn and leaves the heading out", () => {
    expect(call.format).toBe("text");
    expect(call.lines.map((l) => [l.id, l.speaker])).toEqual([
      ["L1", "Sam (Billow PM)"],
      ["L2", "Maya"],
      ["L3", "Sam (Billow PM)"],
      ["L4", "Maya"],
      ["L5", "Maya"],
    ]);
  });

  it("joins a line without a name to the turn before, and keeps two named lines apart", () => {
    expect(call.lines[3].text).toBe("Mostly fine. It is the receipts that bother me.");
    expect(call.lines[4].text).toBe("One more thing: the export.");
  });

  it("gives the roles by the customer named, whatever the case", () => {
    expect(call.customer).toBe("Maya");
    expect(call.lines.map((l) => l.role)).toEqual(["interviewer", "customer", "interviewer", "customer", "customer"]);
    expect(call.warnings).toEqual([]);
  });

  it("takes the second speaker for the customer when none is named, and says so", () => {
    const guessed = parseTranscript(TEXT);
    expect(guessed.customer).toBe("Maya");
    expect(guessed.warnings).toEqual([defaultCustomerWarning("Maya")]);
  });

  it("refuses a customer who does not speak", () => {
    expect(() => parseTranscript(TEXT, { customer: "Tom" })).toThrow(UnknownSpeakerError);
  });

  it("keeps a leading time and does not take it for part of the name", () => {
    const timed = parseTranscript("[00:01:05] Sam: Hello.\n00:01:09 Maya: Hi.");
    expect(timed.lines.map((l) => [l.start, l.speaker, l.text])).toEqual([
      ["00:01:05", "Sam", "Hello."],
      ["00:01:09", "Maya", "Hi."],
    ]);
  });
});

const VTT = `WEBVTT

NOTE Invented for testing. No real person or company.

1
00:00:01.000 --> 00:00:03.000
Sam (Billow PM): How is the bank sync?

2
00:00:04.000 --> 00:00:06.000
Lukas: It drops things,

3
00:00:06.000 --> 00:00:09.000
and then I find out at month end.

4
00:00:09.000 --> 00:00:11.000
Lukas: Every month.

5
00:00:12.000 --> 00:00:14.000
<v Sam (Billow PM)>Sorry &amp; thanks.</v>
`;

describe("WebVTT and SRT", () => {
  it("joins the cues of one speaker into one turn and keeps the times", () => {
    const call = parseTranscript(VTT, { customer: "Lukas" });
    expect(call.format).toBe("vtt");
    expect(call.lines).toEqual([
      { id: "L1", speaker: "Sam (Billow PM)", role: "interviewer", text: "How is the bank sync?", start: "00:00:01.000", end: "00:00:03.000" },
      { id: "L2", speaker: "Lukas", role: "customer", text: "It drops things, and then I find out at month end. Every month.", start: "00:00:04.000", end: "00:00:11.000" },
      { id: "L3", speaker: "Sam (Billow PM)", role: "interviewer", text: "Sorry & thanks.", start: "00:00:12.000", end: "00:00:14.000" },
    ]);
  });

  it("reads SRT", () => {
    const srt = "1\r\n00:00:01,000 --> 00:00:02,000\r\nSam: Hello.\r\n\r\n2\r\n00:00:03,000 --> 00:00:04,000\r\nMaya: Hi there.\r\n";
    expect(detectFormat(srt)).toBe("srt");
    expect(parseTranscript(srt).lines.map((l) => `${l.id} ${l.speaker}: ${l.text}`)).toEqual(["L1 Sam: Hello.", "L2 Maya: Hi there."]);
  });
});
