import { describe, expect, it } from "vitest";
import { DEMO } from "../src/app/wording";
import { brief, briefQuotes } from "../src/demo/brief";
import { loadDemo, type Saved } from "../src/demo/load";
import saved from "../src/demo/data.json";
import { planSplit, quoteCount, themeSlugs, viewDemo } from "../src/demo/view";
import { findQuote, PART_JOIN, quoteParts } from "../src/lib/evidence/verify";

const model = loadDemo();

describe("the demo's data", () => {
  it("shows every finding of the run, none dropped, and one that is in no theme", () => {
    expect(model.findings).toHaveLength(35);
    expect(model.dropped).toEqual([]);
    expect(model.ungrouped).toEqual(["F27"]);
  });

  it("shows only quotes found in their transcript, in the customer's own words, at their lines", () => {
    for (const finding of model.findings) {
      const named = model.calls[finding.customerId].filter((line) => finding.lines.includes(line.id));
      expect(named.map((line) => line.id), finding.id).toEqual(finding.lines);
      expect(named.every((line) => line.role === "customer"), finding.id).toBe(true);
      const text = named.map((line) => line.text).join("\n");
      for (const part of finding.quote.split(PART_JOIN)) expect(findQuote(text, part), `${finding.id}: ${part}`).not.toBeNull();
    }
  });

  it("takes only names, plan and country from the key", () => {
    expect(model.customers).toHaveLength(12);
    for (const customer of model.customers) expect(Object.keys(customer.tags)).toEqual(["plan", "country"]);
    expect(model.countries).toMatchObject({ US: "United States", IN: "India", AE: "United Arab Emirates" });
  });

  // The saved data is run 2's: name, customers, findings, mean weight, score.
  it("ranks and counts the saved data", () => {
    const view = viewDemo(model);
    expect(view.problems.map((t) => [t.name, t.customers, t.findings, t.meanWeight.toFixed(2), t.score.toFixed(2)])).toEqual([
      ["Bank feed reliability issues", 5, 5, "2.60", "13.00"],
      ["Automated overdue reminders", 4, 5, "2.00", "8.00"],
      ["Multi-currency invoicing support", 4, 5, "2.00", "8.00"],
      ["Pricing concerns and churn risk", 3, 4, "2.25", "6.75"],
      ["Tax and VAT setup confusion", 3, 4, "2.00", "6.00"],
      ["Accountant access and export", 3, 3, "1.00", "3.00"],
      ["Receipt capture speed problems", 3, 3, "1.00", "3.00"],
    ]);
    expect(view.praise.map((t) => [t.name, t.customers, t.findings])).toEqual([
      ["Fast invoice creation", 3, 3],
      ["Easy mobile bill creation", 1, 1],
      ["Responsive support team", 1, 1],
    ]);
    expect(view.calls).toBe(12);
  });

  it("counts the mix of severities by code", () => {
    const mixes = Object.fromEntries(viewDemo(model).problems.map((t) => [t.name, t.mix]));
    expect(mixes["Bank feed reliability issues"]).toEqual({ blocker: 3, major: 2, minor: 0, none: 0 });
    // F11 came with no severity: it is counted as such, and weighs 1.
    expect(mixes["Accountant access and export"]).toEqual({ blocker: 0, major: 0, minor: 2, none: 1 });
  });

  it("drops a quote changed by one word", () => {
    const changed = structuredClone(saved) as Saved;
    const finding = changed.calls[0].findings[0];
    expect(finding.quote).toContain("dollars");
    finding.quote = finding.quote.replace("dollars", "pesos");
    const after = loadDemo(changed);
    expect(after.dropped).toEqual(["F1"]);
    expect(after.findings.map((f) => f.id)).not.toContain("F1");
    const theme = viewDemo(after).problems.find((t) => t.name === "Multi-currency invoicing support")!;
    expect([theme.customers, theme.findings]).toEqual([4, 4]);
  });
});

describe("a theme's name in the address", () => {
  const themes = ["Bank feed: issues", "Bank feed issues", "Café, naïve & more", "¡¡!!"].map((name) => ({ name, findingIds: [] }));

  it("is made of its words, and no two are the same", () => {
    expect(themeSlugs(themes)).toEqual(["bank-feed-issues", "bank-feed-issues-2", "cafe-naive-more", "4"]);
  });

  // Live themes are named from the visitor's calls, and an address can end up in the host's records.
  it("is a number for live results, so that nothing from a call is in the address", () => {
    expect(themeSlugs(themes, true)).toEqual(["1", "2", "3", "4"]);
  });
});

describe("the brief", () => {
  it("holds the top three with their counts, two quotes each from two customers, and the note", () => {
    const text = brief(model);
    expect(text).toContain(DEMO.note(12));
    expect(text).toContain("Filters: none.");
    expect([...text.matchAll(/^### (.+)$/gm)].map((m) => m[1])).toEqual(["1. Bank feed reliability issues", "2. Automated overdue reminders", "3. Multi-currency invoicing support"]);
    expect(text).toContain("5 customers · 5 findings · 3 blockers, 2 major, 0 minor · Score 13");
    // The bank feed's two most severe quotes are Arjun's and Lukas's. Sophie's (major) stands between them in the theme and is passed over.
    expect(text).toContain("> Arjun, Lines L20, L22");
    expect(text).toContain("> Lukas, Lines L32, L34");
    expect(text).not.toContain("> Sophie, Line L25");
    // Six quotes; each of the parts of a quote in parts has a line of its own (PQ-50).
    const parts = viewDemo(model).problems.slice(0, 3).flatMap((theme) => briefQuotes(theme)).flatMap((f) => quoteParts(model.calls[f.customerId], f));
    expect(text.match(/^> "/gm)).toHaveLength(parts.length);
    for (const theme of viewDemo(model).problems.slice(0, 3)) expect(new Set(briefQuotes(theme).map((f) => f.customerId)).size).toBe(2);
  });

  it("keeps a name from a model on one line, with no Markdown or HTML of its own", () => {
    const themes = model.themes.map((t) => (t.name === "Bank feed reliability issues" ? { ...t, name: "Bank *feed*\n## <b>[x](y)</b>" } : t));
    expect(brief({ ...model, themes })).toContain("### 1. Bank \\*feed\\* \\#\\# \\<b\\>\\[x\\](y)\\</b\\>\n");
  });

  it("names the filters in use and recounts", () => {
    const text = brief(model, { plan: ["Pro"], country: ["IN", "DE"] });
    expect(text).toContain("Filters: Plan: Pro; Country: India, Germany.");
    expect(text).toContain("Counting 2 of 12 calls.");
    expect(text).toContain("### 1. Bank feed reliability issues");
    expect(brief(model, { plan: ["Free"], country: ["IN"] })).toContain(DEMO.empty);
    expect(brief(model, { plan: ["Pro"], country: ["CA"] })).toContain(DEMO.noProblems);
  });
});

describe("the number cards and the plan ring", () => {
  // All calls: the 35 findings of the run. Pro, by the working under "the filters" below: 4 + 3 + 2 + 2 + 2 problems, 2 praise, 1 in no theme = 16.
  it("counts the quotes that are shown for a filter", () => {
    expect(quoteCount(viewDemo(model))).toBe(35);
    expect(quoteCount(viewDemo(model, { plan: ["Pro"] }))).toBe(16);
    expect(quoteCount(viewDemo(model, { plan: ["Free"], country: ["IN"] }))).toBe(0);
  });

  // The bank feed's five customers: two are on Pro (above), the other three on Business. The larger share comes first; a plan with none (Free) is left out.
  it("splits a theme's customers by plan", () => {
    const [bank] = viewDemo(model).problems;
    expect(planSplit(model, bank)).toEqual([
      { plan: "Business", customers: 3 },
      { plan: "Pro", customers: 2 },
    ]);
    const proBank = viewDemo(model, { plan: ["Pro"] }).problems.find((t) => t.name === bank.name)!;
    expect(planSplit(model, proBank)).toEqual([{ plan: "Pro", customers: 2 }]);
  });
});

describe("the filters", () => {
  // Worked by hand. Pro: Arjun (C2), Lukas (C4), Grace (C7), Kenji (C8), Nadia (C9), Femi (C12).
  // Reminders F7, F15, F16, F34: 3 customers, 4 findings, all major, 3 x 2 = 6.
  // Currencies F6, F25, F26: 3 customers, 3 findings, all major, 3 x 2 = 6.
  // Bank feed F5, F17: 2 customers, 2 findings, both blocker, 2 x 3 = 6.
  // Accountant F8, F35: 2 customers, 2 findings, both minor, 2 x 1 = 2. Tax F13, F14: 1 customer, 2 findings, both major, 1 x 2 = 2.
  // Pricing and receipts: no Pro customer.
  it("recounts everything for plan Pro, and the top three change", () => {
    const view = viewDemo(model, { plan: ["Pro"] });
    expect(view.calls).toBe(6);
    expect(view.problems.map((t) => [t.name, t.customers, t.findings, t.score])).toEqual([
      ["Automated overdue reminders", 3, 4, 6],
      ["Multi-currency invoicing support", 3, 3, 6],
      ["Bank feed reliability issues", 2, 2, 6],
      ["Accountant access and export", 2, 2, 2],
      ["Tax and VAT setup confusion", 1, 2, 2],
    ]);
    expect(view.praise.map((t) => [t.name, t.customers, t.findings])).toEqual([
      ["Easy mobile bill creation", 1, 1],
      ["Fast invoice creation", 1, 1],
    ]);
    expect(view.ungrouped.map((f) => f.id)).toEqual(["F27"]);
  });

  it("shows nothing when no call matches", () => {
    const view = viewDemo(model, { plan: ["Free"], country: ["IN"] });
    expect(view).toEqual({ calls: 0, problems: [], praise: [], ungrouped: [] });
  });

  it("takes either of two values of one tag, and both tags together", () => {
    expect(viewDemo(model, { country: ["IN", "DE"] }).calls).toBe(2);
    expect(viewDemo(model, { plan: ["Pro"], country: ["IN", "US"] }).calls).toBe(1);
  });
});
