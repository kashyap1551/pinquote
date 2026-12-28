import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import reading from "@/demo/shop-reading.json";
import { SHOP_FILE, shopReport } from "@/demo/shop";
import { PART_JOIN } from "@/lib/evidence/verify";
import { ownText } from "@/lib/transcript/desk";
import { modelOf } from "@/live/business";
import { NO_NOTES } from "@/live/notes";
import { alsoTied, headline, noLost, reportMarkdown } from "@/live/reportText";
import { REPORT } from "@/app/wording";

// PQ-89: the example of an online shop. The shop, its people, its customers and the AI's answers are invented.

const raw = readFileSync(`fixtures/desk/${SHOP_FILE}`, "utf8");
const { study, totals } = shopReport(raw);
const model = modelOf(study);
const { report } = model;

type Comment = { plain_body: string; public: boolean; author_id: number };
const tickets = raw.trim().split("\n").flatMap((line) => (JSON.parse(line) as { ticket?: { id: number; comments: Comment[] } }).ticket ?? []);
/** The words of one ticket that anybody outside the business could have seen. */
const publicOf = (number: string) => tickets.find((ticket) => String(ticket.id) === number)!.comments.filter((comment) => comment.public).map((comment) => ownText(comment.plain_body));

describe("the example of an online shop", () => {
  it("shows every answer that was written by hand, and leaves none out", () => {
    expect(study.moments).toHaveLength(reading.moments.length);
    expect([study.dropped, study.failed, study.conversations.length, totals.tickets]).toEqual([0, 0, tickets.length, tickets.length]);
  });

  it("holds no quote that does not stand in its ticket, in a public message", () => {
    for (const moment of study.moments) {
      const number = study.conversations.find((c) => c.id === moment.conversation)!.ticket!;
      for (const part of moment.quote.split(PART_JOIN)) expect(publicOf(number).some((words) => words.includes(part)), `${number}: ${part}`).toBe(true);
    }
  });

  it("holds no internal note and no automatic message, anywhere in what the page is given", () => {
    const given = JSON.stringify({ study, totals }) + reportMarkdown(model, NO_NOTES, "x", "x");
    expect(raw.match(/INTERNAL-NOTE/g)!.length).toBeGreaterThan(2);
    expect(totals.left.notes).toBe(raw.match(/INTERNAL-NOTE/g)!.length);
    expect(totals.left.auto).toBeGreaterThan(0);
    expect(given).not.toContain("INTERNAL-NOTE");
    expect(given).not.toContain("We have opened a ticket");
  });

  it("names none of the shop's people, also not under the page", () => {
    const given = JSON.stringify({ study, totals }) + reportMarkdown(model, NO_NOTES, "x", "x");
    for (const { name } of reading.team) for (const word of name.split(" ")) expect(given, word).not.toMatch(new RegExp(`\\b${word}\\b`));
  });

  it("protects the colleague: what was seen with one person only is a line with no quote", () => {
    expect(report.onePerson.map((p) => p.title)).toEqual(["A promised tracking link never comes"]);
    const written = reportMarkdown(model, NO_NOTES, "x", "x");
    for (const moment of report.onePerson.flatMap((p) => p.moments)) expect(written).not.toContain(moment.quote);
    expect(model.yours.size).toBe(0);
  });

  it("shows the problems that more than one customer and more than one of its people had", () => {
    expect(report.main.map((p) => [p.title, p.customers.length])).toEqual([
      ["Glass shades arrive broken", 8],
      ["Orders are not sent when we say they will be", 6],
      ["Customers get different answers about returns", 5],
      ["No spare glass shade can be bought", 4],
    ]);
    expect(report.once).toHaveLength(2);
  });
});

// PQ-94: what a stranger's walk and the two owners' walks said of this page and the other example.
describe("what the report says beside the problems", () => {
  const model = modelOf(shopReport(raw).study);

  it("says nothing of lost sales where every conversation is a ticket, and still does for chats", () => {
    expect(noLost(model)).toBe(false);
    expect(noLost({ ...model, study: { ...model.study, conversations: model.study.conversations.map((c) => ({ ...c, ticket: undefined })) } })).toBe(true);
    expect(reportMarkdown(model, NO_NOTES, "x", "x")).not.toContain(REPORT.noLost);
  });

  it("says how many more problems are as big as the first", () => {
    const [first] = model.top;
    const twins = { ...model, top: [first, { ...first }, { ...first }], more: [] };
    expect([alsoTied(model), alsoTied(twins)]).toEqual([0, 2]);
    expect(headline(twins)).toMatch(/^Among the biggest things: .+ 2 more are just as big\.$/);
  });
});
