import { describe, expect, it } from "vitest";
import { parseTranscript } from "@/lib/transcript/parse";
import { redactText, redactTranscript } from "@/lib/transcript/redact";

// Every address and number here is invented.

describe("removing emails and phone numbers", () => {
  it.each([
    ["Write to maya.k+billow@example.co.uk today.", "Write to [email removed] today.", 1, 0],
    ["Call +1 (415) 555-0142.", "Call [phone removed].", 0, 1],
    ["Mine is +44 20 7946 0958, or 07700 900123.", "Mine is [phone removed], or [phone removed].", 0, 2],
    ["Ring 98765 43210 or 612 345 678.", "Ring [phone removed] or [phone removed].", 0, 2],
    ["The office is 555-0142.", "The office is [phone removed].", 0, 1],
    ["(030) 901820 after lunch", "[phone removed] after lunch", 0, 1],
  ])("cleans %s", (before, after, emails, phones) => {
    expect(redactText(before)).toEqual({ text: after, emails, phones });
  });

  it.each([
    "We sent 12,500 invoices in 2025.",
    "Since 2026-11-02, or 02.11.2026.",
    "From 2024 - 2025 it grew.",
    "About 10 000 000 yen.",
    "Invoice INV20260042 is late.",
    "It costs $29 for 15 users, 3 times a week.",
  ])("leaves %s alone", (text) => {
    expect(redactText(text)).toEqual({ text, emails: 0, phones: 0 });
  });

  it("keeps every line and its number, and renames a speaker shown by an address", () => {
    const call = parseTranscript("Sam: Your email?\nlee@example.com: It is lee@example.com.\nSam: And a number?\nlee@example.com: +61 412 345 678", { customer: "lee@example.com" });
    const { transcript, emails, phones } = redactTranscript(call);
    expect(transcript.lines.map((l) => `${l.id} ${l.speaker}: ${l.text}`)).toEqual([
      "L1 Sam: Your email?",
      "L2 Speaker 2: It is [email removed].",
      "L3 Sam: And a number?",
      "L4 Speaker 2: [phone removed]",
    ]);
    expect(transcript.customer).toBe("Speaker 2");
    expect([emails, phones]).toEqual([1, 1]);
  });
});
