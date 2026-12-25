import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import nextConfig from "../next.config";
import { LIVE, PRIVACY, SPEC, ZDR } from "../src/app/wording";
import { consent, privacyWords, specNote, zdrWordsOn } from "../src/app/zdrWords";
import { specZdrIsOn } from "../src/lib/config";

// PQ-49: the words for the spec step on zero data retention show only when the setting SPEC_ZDR is on. With it off, the site says what it said
// before: the spec step goes to Anthropic, which may keep what it gets for up to 30 days.

const joined = (words: ReturnType<typeof privacyWords>) => words.sections.flatMap((section) => section.text).join("\n");

describe("which words show", () => {
  it("are the ZDR words only when the flag is exactly on", () => {
    expect([undefined, "", "off", "yes", "ON", " on"].map((flag) => zdrWordsOn(flag))).toEqual([false, false, false, false, false, false]);
    expect(zdrWordsOn("on")).toBe(true);
  });

  it("follows the setting: next.config puts the flag in only when SPEC_ZDR is on, by the same test the spec step's route uses", () => {
    expect(specZdrIsOn({ SPEC_ZDR: "on" })).toBe(true);
    expect(specZdrIsOn({ SPEC_ZDR: " on " })).toBe(true);
    for (const value of [undefined, "", "off", "true", "1", "ON"]) expect(specZdrIsOn({ SPEC_ZDR: value })).toBe(false);
    // The tests run with the setting cleared (tests/setup/cleanEnv.ts): the site as it is built here has the old words.
    expect(nextConfig.env).toEqual({ PINQUOTE_ZDR_WORDS: "", PINQUOTE_FREE: "" });
  });
});

describe("SPEC_ZDR off: the words are the ones in force", () => {
  it("say the spec step goes to Anthropic", () => {
    expect(specNote(false)).toBe(SPEC.liveNote);
    expect(specNote(false)).toContain("They go to Anthropic, which may keep them for up to 30 days");
    expect(consent(false)).toBe(LIVE.consent);
    expect(consent(false)).toContain("go to Anthropic, which may keep them for up to 30 days");
    expect(privacyWords(false)).toBe(PRIVACY);
    expect(PRIVACY.inShort[2]).toContain("go to Anthropic when you draft a spec");
    expect(PRIVACY.sections.map((s) => s.title)).toContain("What Anthropic keeps when you draft a spec");
  });

  it("are what the page shows when the flag is not given", () => {
    expect(privacyWords()).toBe(PRIVACY);
    expect(specNote()).toBe(SPEC.liveNote);
    expect(consent()).toBe(LIVE.consent);
  });
});

describe("SPEC_ZDR on: the words say the spec step goes through OpenRouter", () => {
  const on = privacyWords(true);

  it("change the note, the consent sentence and the summary, and no longer say Anthropic has the spec step's quotes", () => {
    expect(specNote(true)).toBe(ZDR.specNote);
    expect(consent(true)).toBe(ZDR.consent);
    // The line on the business report (PQ-60) is not about the spec step.
    for (const words of [specNote(true), consent(true), on.inShort.slice(0, 5).join("\n")]) {
      expect(words).not.toContain("Anthropic");
      expect(words).not.toContain("30 days");
      expect(words).not.toContain("longer in some cases");
    }
    expect(specNote(true)).toContain("through OpenRouter");
    expect(consent(true)).toContain("go through OpenRouter too");
    // The first half of the consent sentence is the one in force: only the spec step's half changes.
    expect(consent(true).split("If I later press")[0]).toBe(LIVE.consent.split("If I later press")[0]);
  });

  it("change three sections and keep the rest, in place", () => {
    // The places privacyWords() swaps are the ones it means to.
    expect([3, 4, 6].map((at) => PRIVACY.sections[at].title)).toEqual(["What OpenRouter and the companies behind it keep", "What is sent, and to whom", "What Anthropic keeps when you draft a spec"]);
    expect(on.sections).toHaveLength(PRIVACY.sections.length);
    on.sections.forEach((section, at) => {
      if ([3, 4].includes(at)) expect(section.title).toBe(PRIVACY.sections[at].title);
      else if (at === 6) expect(section.title).toBe("Who runs the model that drafts the spec");
      else expect(section).toBe(PRIVACY.sections[at]);
    });
    expect(on.sections[3].text.slice(0, 2)).toEqual(PRIVACY.sections[3].text.slice(0, 2));
    expect(on.sections[4].text).toHaveLength(PRIVACY.sections[4].text.length - 1);
    expect(on.sections[4].text.slice(0, 3)).toEqual(PRIVACY.sections[4].text.slice(0, 3));
    expect(on.sections[4].text.at(-1)).toBe(PRIVACY.sections[4].text.at(-1));
    expect(on.inShort).toHaveLength(6);
    expect([0, 1, 4, 5].map((at) => on.inShort[at])).toEqual([0, 1, 4, 5].map((at) => PRIVACY.inShort[at]));
  });

  it("drop every sentence that says the spec step goes to Anthropic or is kept for 30 days", () => {
    const text = joined(on);
    for (const gone of ["This step does not go through OpenRouter", "switch the spec step back", "There is no zero data retention for the spec step", "cannot delete what Anthropic has", "go to Anthropic when you draft a spec", "Anthropic may keep what"]) {
      expect(text, gone).not.toContain(gone);
      expect(on.inShort.join("\n"), gone).not.toContain(gone);
    }
    // What still names Anthropic is true with the setting on: the recording fallback's mark of who spoke, the account's setting, the spec paragraph's
    // "Anthropic's own endpoint is not used", and the new section.
    expect(on.sections.filter((s) => s.text.some((p) => (p ?? "").includes("Anthropic"))).map((s) => s.title)).toEqual([
      "If you upload a recording",
      "What OpenRouter and the companies behind it keep",
      "What is sent, and to whom",
      "Who runs the model that drafts the spec",
      // PQ-60: not the spec step.
      "If you make a report on your business",
    ]);
    expect(text).toContain("Claude Haiku 5.5, after emails and phone numbers are removed");
    expect(text).toContain("If neither answers, the draft fails");
  });

  it("have each summary line resting on a phrase the sections say", () => {
    const rests: [number, string[]][] = [
      [2, ["through OpenRouter to an AI model", "draft a spec", "zero data retention"]],
      [3, ["No call, result or name is saved", "Delete everything", "cannot delete what a provider keeps"]],
    ];
    for (const [line, phrases] of rests) for (const phrase of phrases) expect(`${joined(on)}\n${on.inShort[line]}`, `line ${line + 1}: ${phrase}`).toContain(phrase);
  });
});

describe("the section on who runs the model", () => {
  const vendor = readFileSync("docs/day0/PQ-49-VENDOR-PAGES.md", "utf8").replace(/`/g, "");
  const page = readFileSync("src/app/privacy/page.tsx", "utf8");

  it("quotes Google and Amazon word for word, as the record of the pages read on 16 December 2026 has them", () => {
    const quotes = ZDR.whoRuns.text.flatMap((paragraph) => [...paragraph.matchAll(/“([^”]+)”/g)].map((m) => m[1])).filter((quote) => quote.length >= 20);
    expect(quotes.length).toBeGreaterThanOrEqual(9);
    // The record leaves out only a link's brackets; it keeps each quotation as the page has it.
    for (const quote of quotes) expect(vendor, quote).toContain(quote.replace(/’/g, "'"));
  });

  it("names both companies, the date read, what the pages do not settle, and links each page it quotes", () => {
    const text = ZDR.whoRuns.text.join("\n");
    for (const needle of ["Google (Vertex AI)", "Amazon Bedrock", "16 December 2026", "does not name Claude Haiku 5.5", "settle zero retention for this model", "Haiku >=5.5 when advancedAiEnabled"]) expect(text, needle).toContain(needle);
    for (const key of Object.keys(ZDR.whoRuns.links)) expect(page, key).toMatch(new RegExp(`\\b${key}: "https://`));
    expect(Object.keys(ZDR.whoRuns.links)).toEqual(["zdrList", "googleGovernance", "googleAbuse", "awsRetention", "awsFaq"]);
  });

  it("never writes the setting's name, which the build's scan looks for in what is served", () => {
    expect(JSON.stringify(ZDR)).not.toMatch(/SPEC_ZDR/);
  });
});
