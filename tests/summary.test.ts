import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { brief } from "@/demo/brief";
import { readLive } from "@/lib/live/pipeline";
import { parseTranscript } from "@/lib/transcript/parse";
import { liveModel } from "@/live/model";
import { CALL_ONE, fakeProvider } from "./fixtures/live";
import saved from "@/demo/data.json";
import { loadDemo, type Saved } from "@/demo/load";
import { GENDERED, shownSummary } from "@/lib/insights/summary";

describe("the pronoun gate", () => {
  it.each([
    // The two summaries of C9 in the live run of 2026-12-08.
    [
      "the customer has to rebuild each invoice in foreign currencies manually, which consumes a large part of her Thursday",
      "the customer has to rebuild each invoice in foreign currencies manually, which consumes a large part of the customer's Thursday",
    ],
    ["the customer finds creating bills from her phone quick and not burdensome", "the customer finds creating bills from the customer's phone quick and not burdensome"],
    ["She says the export fails", "The customer says the export fails"],
    ["It annoys him", "It annoys the customer"],
    ["Her accountant can't log in", "The customer's accountant can't log in"],
    ["The plan suits her.", "The plan suits the customer."],
    ["his team", "the customer's team"],
    ["hers", "the customer's"],
    ["he waits, and SHE waits too", "the customer waits, and the customer waits too"],
    ["The feed is wrong. He checks it! His books suffer? She stops.", "The feed is wrong. The customer checks it! The customer's books suffer? The customer stops."],
    ['"He left," the note says', '"The customer left," the note says'],
    ['The customer pays for her "Pro" plan and her $19 add-on', 'The customer pays for the customer\'s "Pro" plan and the customer\'s $19 add-on'],
    ["The idea helps her, not him", "The idea helps the customer, not the customer"],
    // PQ-05e: what follows "her" says whether it is "the customer" or "the customer's".
    ["The setup confused her and she now has to", "The setup confused the customer and the customer now has to"],
    ["The team gave her a refund", "The team gave the customer a refund"],
    ["Support asked her to export", "Support asked the customer to export"],
    ["it annoys her.", "it annoys the customer."],
    ["her accountant", "the customer's accountant"],
    ["from her phone", "from the customer's phone"],
    ["her Thursday", "the customer's Thursday"],
    ["It slows her AND her team", "It slows the customer AND the customer's team"],
    ["Support called her again", "Support called the customer again"],
    // A word is read whole: "in-house" is not "in", and "insights" is not "in".
    ["her in-house tool and her insights", "the customer's in-house tool and the customer's insights"],
  ])("rewrites %j", (sent, shown) => {
    expect(shownSummary(sent)).toBe(shown);
  });

  it("leaves words that only hold the letters", () => {
    const text = "The customer is here to share there with the fisher at Hershey, as the heading and history show theirs.";
    expect(shownSummary(text)).toBe(text);
  });

  it("leaves nothing that the zero-tolerance bar would count", () => {
    for (const text of ["He left.", "when SHE sends it", "tell him", "The setup confused her.", "his books", "The idea was hers", "he's unsure", "he/she", "her and his"]) {
      expect(GENDERED.test(shownSummary(text)), text).toBe(false);
    }
  });
});

describe("a summary reaches a page, the results file or an export through the gate only", () => {
  // The results file is held in tests/day0.test.ts, where a whole run is made.
  const changed = structuredClone(saved) as Saved;
  for (const call of changed.calls) for (const finding of call.findings) finding.summary = "She says his bill annoys her.";
  const model = loadDemo(changed);

  it("on the demo page", () => {
    expect(model.findings).toHaveLength(35);
    for (const finding of model.findings) expect(finding.summary).toBe("The customer says the customer's bill annoys the customer.");
  });

  // Not read for pronouns: its quotes are the customer's own words, and may hold them.
  it("and the brief, the one export, holds no summary", () => {
    expect(brief(model)).not.toContain("bill annoys");
  });

  // The words the owner approved on 2026-12-08.
  it("and the demo's two rewritten sentences read as approved", () => {
    const summaries = loadDemo(saved as Saved).findings.map((f) => f.summary);
    expect(summaries).toContain("The tax setup confused the customer and the customer now has to redo invoices each week.");
    expect(summaries).toContain("Scanning receipts with the customer's phone is slow and annoying.");
  });

  it("and no other source file takes a summary", () => {
    const sources = ["src", "scripts"].flatMap((dir) => readdirSync(dir, { recursive: true, encoding: "utf8" }).filter((f) => /\.tsx?$/.test(f)).map((f) => join(dir, f)));
    const takes = sources.filter((file) => /\.summary\b|[{,]\s*summary\s*[,}:]/.test(readFileSync(file, "utf8")));
    // A new file here is a new way out: send its summaries through shownSummary, then name it. prompts.ts and schemas.ts speak to the model only.
    // day0/pipeline.ts (PQ-12) speaks to the model too: the live check has it send summaries through the gate, as live mode does.
    // Feedback.tsx and feedback/store.ts (PQ-10) put in the exported file the summary of a finding the page shows, which is a ShownSummary already.
    // business/analyse.ts (PQ-59) sends every summary through the gate when it takes it; business/report.ts takes it from there; businessPrompts.ts speaks to the model.
    // live/business.ts (PQ-60) takes them through checkMoments, and only hides names in them after that. lib/business/handler.ts is handed summaries to group.
    // day0/companiesEval.ts (PQ-68) only searches them for the words of a planted order, and shows and writes none.
    expect(takes.sort()).toEqual(["src/app/demo/Demo.tsx", "src/app/demo/Feedback.tsx", "src/demo/load.ts", "src/feedback/store.ts", "src/lib/ai/businessPrompts.ts", "src/lib/ai/prompts.ts", "src/lib/ai/schemas.ts", "src/lib/business/analyse.ts", "src/lib/business/handler.ts", "src/lib/business/report.ts", "src/lib/day0/companiesEval.ts", "src/lib/day0/pipeline.ts", "src/lib/day0/report.ts", "src/lib/day0/score.ts", "src/lib/live/pipeline.ts", "src/live/business.ts", "src/live/model.ts"].map((f) => join(f)));
  });

  // Live mode (PQ-09): the server gates what it returns, and the browser gates what it was given.
  it("and in live mode, on the server and again in the browser", async () => {
    const said = "She says his bill annoys her.";
    const gated = "The customer says the customer's bill annoys the customer.";
    const call = parseTranscript(CALL_ONE);
    const answers = { "extract-1": { findings: [{ kind: "pain", severity: "major", summary: said, quote: "The export keeps failing every Friday", lines: ["L2"] }] }, group: { themes: [] } };
    const result = await readLive([call], fakeProvider(answers).provider);
    expect(result.calls[0].findings[0].summary).toBe(gated);
    result.calls[0].findings[0].summary = said;
    expect(liveModel({ calls: [{ name: "A customer", plan: "", country: "", lines: call.lines }], result }).findings[0].summary).toBe(gated);
  });
});
