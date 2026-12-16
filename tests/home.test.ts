import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { NONE, Overview } from "../src/app/demo/Overview";
import { Site } from "../src/app/Site";
import { DEMO, HOME, LIVE } from "../src/app/wording";
import { scoreLine } from "../src/demo/brief";
import { loadDemo } from "../src/demo/load";
import type { DemoModel } from "../src/demo/view";
import { findQuote, PART_JOIN } from "../src/lib/evidence/verify";
import { matches, rankThemes } from "../src/lib/insights/rank";

// The home page's zero-tolerance gates: every number and quote on it is what the code reads from the demo data, and the mosaic's lit squares
// are the number in its words. The page is also drawn from altered data, where a number typed into it would no longer be right.

const real = loadDemo();

/** Without the first three calls, and with two findings taken out of their themes: every number on the page changes. */
function altered(model: DemoModel): DemoModel {
  const customers = model.customers.slice(3);
  const kept = new Set(customers.map((c) => c.id));
  const findings = model.findings.filter((f) => kept.has(f.customerId));
  const ids = new Set(findings.map((f) => f.id));
  const loose = model.themes.at(-1)!.findingIds.filter((id) => ids.has(id)).slice(0, 2);
  const themes = model.themes.map((t) => ({ ...t, findingIds: t.findingIds.filter((id) => ids.has(id) && !loose.includes(id)) })).filter((t) => t.findingIds.length > 0);
  return { ...model, customers, findings, themes, ungrouped: [...model.ungrouped.filter((id) => ids.has(id)), ...loose] };
}

/** Each element that carries the attribute, whole. */
function blocks(html: string, attribute: string): string[] {
  return [...html.matchAll(new RegExp(`<(\\w+)[^>]*\\s${attribute}[=\\s>]`, "g"))].map((open) => {
    const tags = new RegExp(`<${open[1]}[\\s>]|</${open[1]}>`, "g");
    tags.lastIndex = open.index;
    let depth = 0;
    for (let tag = tags.exec(html); tag; tag = tags.exec(html)) {
      depth += tag[0].startsWith("</") ? -1 : 1;
      if (depth === 0) return html.slice(open.index, tags.lastIndex);
    }
    throw new Error(`no end for ${attribute}`);
  });
}

/** The words as a visitor reads them, with all space taken out so that the markup's own breaks do not matter. */
const words = (html: string) =>
  html
    .replace(/<[^>]+>/g, "")
    .replaceAll("&#x27;", "'")
    .replaceAll("&quot;", '"')
    .replaceAll("&amp;", "&")
    .replace(/\s+/g, "");
const squash = (...parts: string[]) => parts.join("").replace(/\s+/g, "");

const counted = (model: DemoModel) => {
  const [top] = rankThemes(model.themes, model.findings, model.customers, {}).problems;
  return { top, calls: model.customers.filter((c) => matches(c, {})).length, quotes: model.findings.length, ungrouped: model.ungrouped.length };
};

describe.each([
  ["the demo's data", real],
  ["altered data", altered(real)],
])("the home page, drawn from %s", (_, model) => {
  const html = renderToStaticMarkup(createElement(Site, { model }));
  const { top, calls, quotes, ungrouped } = counted(model);

  it("counts the top theme on its gradient card, with one square for each call", () => {
    const [card, ...more] = blocks(html, "data-hero");
    expect(more).toEqual([]);
    expect(words(card)).toBe(squash(DEMO.topTheme, DEMO.callCount(calls), DEMO.ofAll(top.customers, calls), DEMO.customersWord(calls), top.name));
    const squares = [...card.matchAll(/data-call="([^"]*)" data-lit="(true|false)"/g)].map((m) => ({ call: m[1], lit: m[2] === "true" }));
    expect(squares.map((s) => s.call)).toEqual(model.customers.map((c) => c.id));
    expect(squares.filter((s) => s.lit).length).toBe(top.customers);
    expect(squares.filter((s) => s.lit).map((s) => s.call).sort()).toEqual([...top.customerIds].sort());
  });

  it("gives the three numbers", () => {
    expect(words(blocks(html, "data-numbers")[0])).toBe(
      squash(DEMO.callCount(calls), DEMO.callsNote, DEMO.quoteCount(quotes), DEMO.quotesNote, DEMO.findings(ungrouped), DEMO.ungrouped),
    );
  });

  it("shows only quotes found in their calls, each once, with who said it", () => {
    const cards = blocks(html, "data-quote");
    const ids = cards.map((card) => /data-quote="([^"]*)"/.exec(card)![1]);
    expect(ids.length).toBeGreaterThanOrEqual(4);
    expect(new Set(ids).size).toBe(ids.length);
    cards.forEach((card, i) => {
      const finding = model.findings.find((f) => f.id === ids[i])!;
      const customer = model.customers.find((c) => c.id === finding.customerId)!;
      const call = model.calls[finding.customerId].filter((line) => finding.lines.includes(line.id));
      expect(call.every((line) => line.role === "customer"), finding.id).toBe(true);
      for (const part of finding.quote.split(PART_JOIN)) expect(findQuote(call.map((line) => line.text).join("\n"), part), `${finding.id}: ${part}`).not.toBeNull();
      const who = `${customer.name}, ${DEMO.planName(customer.tags.plan)}`;
      // A quote in parts is each part in its own marks, with the words that say so between them (PQ-50).
      const parts = finding.quote.split(PART_JOIN);
      const said = parts.map((part) => `“${part}”`).join(DEMO.laterInCall);
      const expected =
        i === 0
          ? // The card's large mark is drawn apart from the words, so a whole quote has none of its own.
            squash("“", parts.length > 1 ? said : finding.quote, who, ", ", DEMO.lines(finding.lines), DEMO.verified)
          : squash(DEMO.kinds[finding.kind], DEMO.verified, said, who, ", ", model.countries[customer.tags.country]);
      expect(words(card), finding.id).toBe(expected);
    });
  });

  // The first quoted card is the one over the gradient; the rest are the wall.
  it("quotes four different customers on its wall", () => {
    const wall = blocks(html, "data-quote")
      .slice(1)
      .map((card) => model.findings.find((f) => f.id === /data-quote="([^"]*)"/.exec(card)![1])!.customerId);
    expect(wall).toHaveLength(4);
    expect(new Set(wall).size).toBe(4);
  });

  // The picture's own numbers and quotes are checked on the demo itself; here, that it is the demo drawn from the same data.
  it("draws its picture of the demo from the same data", () => {
    expect(blocks(html, "data-picture")[0]).toContain(renderToStaticMarkup(createElement(Overview, { model, filter: NONE })));
  });

  it("says how it works in sentences the product says elsewhere, the weights read from the ranking", () => {
    expect(words(blocks(html, "data-method")[0])).toBe(squash(HOME.how, LIVE.speakerNote, DEMO.exactText, scoreLine()));
  });

  it("types no number in: outside the card, the numbers, the quotes, the picture and the method, only the note has one", () => {
    const rest = ["data-picture", "data-hero", "data-numbers", "data-quote", "data-method"].flatMap((attribute) => blocks(html, attribute)).reduce((page, block) => page.replace(block, ""), html);
    expect(words(rest).replace(squash(DEMO.note(model.customers.length)), "")).not.toMatch(/\d/);
  });
});

it("the altered data really changes every number", () => {
  const [a, b] = [counted(real), counted(altered(real))];
  expect([a.top.customers, a.calls, a.quotes, a.ungrouped].filter((n, i) => n === [b.top.customers, b.calls, b.quotes, b.ungrouped][i])).toEqual([]);
});
