import { describe, expect, it } from "vitest";
import { DEMO } from "@/app/wording";
import { brief } from "@/demo/brief";
import { loadDemo } from "@/demo/load";
import { findQuote, PART_JOIN, quoteParts } from "@/lib/evidence/verify";
import type { Line } from "@/lib/transcript/parse";

// PQ-50: a quote joined from several places is shown in parts, and each part is word for word in the customer's lines.

const model = loadDemo();
const partsOf = (finding: (typeof model.findings)[number]) => quoteParts(model.calls[finding.customerId], finding);

/** The finding of that customer on those lines. */
function findingOf(name: string, lines: string[]) {
  const id = model.customers.find((c) => c.name === name)!.id;
  return model.findings.find((f) => f.customerId === id && f.lines.join() === lines.join())!;
}

const line = (n: number, role: Line["role"], text: string): Line => ({ id: `L${n}`, speaker: role, role, text });

describe("a quote shown in parts", () => {
  it("is what every joined quote of the demo becomes, each part found in a customer's line it names", () => {
    const joined = model.findings.filter((f) => f.quote.includes("…"));
    expect(joined.length).toBeGreaterThan(0);
    for (const finding of model.findings) {
      const parts = partsOf(finding);
      expect(parts.map((part) => part.quote).join(PART_JOIN), finding.id).toBe(finding.quote);
      expect(parts.length > 1, finding.id).toBe(joined.includes(finding));
      for (const part of parts) {
        expect(part.quote, finding.id).not.toContain("…");
        const said = model.calls[finding.customerId].filter((l) => part.lines.includes(l.id));
        expect(said.length, finding.id).toBeGreaterThan(0);
        expect(said.every((l) => l.role === "customer" && finding.lines.includes(l.id)), finding.id).toBe(true);
        expect(findQuote(said.map((l) => l.text).join("\n"), part.quote), `${finding.id}: ${part.quote}`).not.toBeNull();
      }
    }
  });

  it.each([
    ["Arjun", ["L20", "L22"], "This is my biggest headache.", "Last month one client payment appeared two times"],
    ["Lukas", ["L32", "L34"], "The sync silently drops transactions.", "Until it is reliable I cannot close the month"],
  ])("splits %s's bank-feed quote into its two answers", (name, lines, first, second) => {
    const parts = partsOf(findingOf(name, lines));
    expect(parts.map((part) => part.lines)).toEqual(lines.map((id) => [id]));
    expect(parts[0].quote.startsWith(first)).toBe(true);
    expect(parts[1].quote.startsWith(second)).toBe(true);
  });

  it("stays one quote when it stands whole, even with the speaker's own dots in it", () => {
    const call = [line(1, "customer", "We wait… and then it fails."), line(2, "customer", "Every single Friday.")];
    expect(quoteParts(call, { quote: "We wait… and then it fails.", lines: ["L1"] })).toEqual([{ quote: "We wait… and then it fails.", lines: ["L1"] }]);
    // Over two lines that follow one another, a whole quote is one too.
    expect(quoteParts(call, { quote: "then it fails. Every single Friday.", lines: ["L1", "L2"] })).toEqual([{ quote: "then it fails. Every single Friday.", lines: ["L1", "L2"] }]);
  });

  it("is never made of words that are not in the customer's lines", () => {
    const call = [line(1, "interviewer", "Is the sync slow?"), line(2, "customer", "It drops payments.")];
    expect(() => quoteParts(call, { quote: "It drops payments … it is slow", lines: ["L2"] })).toThrow();
    expect(() => quoteParts(call, { quote: "Is the sync slow", lines: ["L1"] })).toThrow();
  });

  it("is written in parts in the brief file, with no joining dots", () => {
    const text = brief(model);
    expect(text).toContain(`> ${DEMO.laterInCall}\n>\n> "Last month one client payment appeared`);
    expect(text).not.toContain("…");
  });
});
