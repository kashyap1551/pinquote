import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Site } from "../src/app/Site";
import { DEMO, HOME, REPORT } from "../src/app/wording";
import saved from "../src/demo/rotaplum.json";
import { modelOf, type Model, type Study } from "../src/live/business";
import { piecesOf } from "../src/live/reportText";

// The home page's zero-tolerance gates (PQ-65): every number, title and quote on it is what the code reads from the example company's report,
// and the lit squares are that problem's conversations. The page is also drawn from altered data, where a number typed into it would be wrong.

const study = saved.study as Study;
const real = modelOf(study);

/** The quotes the report shows. What came up in no problem, such as a good answer nobody asked for, is not among them. */
const shownIn = (m: Model) => [...m.report.main, ...m.report.once].reduce((sum, p) => sum + p.moments.length + p.good.length, 0);

/** Without the first problem and without seven conversations: every number on the page changes. */
function altered(): Model {
  const gone = new Set(study.conversations.filter((c) => !real.top[1].conversations.includes(c.id)).slice(0, 7).map((c) => c.id));
  const moments = study.moments.filter((m) => !gone.has(m.conversation));
  const known = new Set(moments.map((m) => m.id));
  const groups = study.groups.filter((g) => g.title !== real.top[0].title && g.title !== real.top[2].title);
  return modelOf({ ...study, conversations: study.conversations.filter((c) => !gone.has(c.id)), moments, groups: groups.slice(0, 5).map((g) => ({ ...g, momentIds: g.momentIds.filter((id) => known.has(id)) })) });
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

describe.each([
  ["the example's data", real],
  ["altered data", altered()],
])("the home page, drawn from %s", (_, model) => {
  const html = renderToStaticMarkup(createElement(Site, { model }));
  const [first] = model.top;

  it("counts the first problem on its gradient card, with one square for each conversation", () => {
    const [card, ...more] = blocks(html, "data-hero");
    expect(more).toEqual([]);
    expect(words(card)).toBe(squash(HOME.exampleCard, HOME.count(model.study.conversations.length), REPORT.customers(first.customers.length, first.lostCustomers), first.title));
    const squares = [...card.matchAll(/data-call="([^"]*)" data-lit="(true|false)"/g)].map((m) => ({ call: m[1], lit: m[2] === "true" }));
    expect(squares.map((s) => s.call)).toEqual(model.study.conversations.map((c) => c.id));
    expect(squares.filter((s) => s.lit).map((s) => s.call).sort()).toEqual([...first.conversations].sort());
  });

  it("gives the three numbers", () => {
    const { conversations } = model.study;
    expect(words(blocks(html, "data-numbers")[0])).toBe(squash(`${conversations.length}`, HOME.numbers.conversations, `${shownIn(model)}`, HOME.numbers.quotes, `${model.top.length}`, HOME.numbers.problems));
  });

  it("shows only customers' quotes of the report, each once, with the company that said it", () => {
    const cards = blocks(html, "data-quote");
    const ids = cards.map((card) => /data-quote="([^"]*)"/.exec(card)![1]);
    expect(ids).toHaveLength(model.top.length);
    expect(new Set(ids).size).toBe(ids.length);
    cards.forEach((card, i) => {
      const moment = model.study.moments.find((m) => m.id === ids[i])!;
      expect(moment.who, moment.id).toBe("customer");
      expect(model.top[i].moments).toContainEqual(moment);
      for (const piece of piecesOf(moment.quote)) expect(words(card)).toContain(squash(piece));
      expect(words(card)).toContain(squash(model.byId.get(moment.conversation)!.customer));
      expect(words(card)).toContain(squash(DEMO.verified));
    });
  });

  it("types no number in, outside the card, the numbers and the quotes", () => {
    const rest = ["data-hero", "data-numbers", "data-quote"].flatMap((attribute) => blocks(html, attribute)).reduce((page, block) => page.replace(block, ""), html);
    expect(words(rest)).not.toMatch(/\d/);
  });
});

it("the altered data really changes every number", () => {
  const counted = (m: Model) => [m.top[0].title, m.study.conversations.length, shownIn(m), m.top.length];
  const [a, b] = [counted(real), counted(altered())];
  expect(a.filter((n, i) => n === b[i])).toEqual([]);
});
