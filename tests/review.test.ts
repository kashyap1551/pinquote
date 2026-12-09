import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { NONE, Overview } from "../src/app/demo/Overview";
import { Site } from "../src/app/Site";
import { brief, mixText, scoreLine, scoreText } from "../src/demo/brief";
import { loadDemo } from "../src/demo/load";
import { viewDemo } from "../src/demo/view";
import { callsAsDrafts, prepareCall, type LiveCall } from "../src/live/model";

// PQ-22, from the reviewer's walk over the live site: how a severity count, a score and the brief are written. No network.

const model = loadDemo();

describe("the severity count reads as a list", () => {
  it("says blockers for any count but one, and keeps the rest as they were", () => {
    expect(mixText({ blocker: 3, major: 2, minor: 0, none: 0 })).toBe("3 blockers, 2 major, 0 minor");
    expect(mixText({ blocker: 1, major: 0, minor: 2, none: 0 })).toBe("1 blocker, 0 major, 2 minor");
    expect(mixText({ blocker: 0, major: 1, minor: 0, none: 1 })).toBe("0 blockers, 1 major, 0 minor, 1 not rated");
  });
});

describe("a score is whole or has one decimal", () => {
  it("rounds to one decimal, and leaves a whole score whole", () => {
    expect(["13", "8", "6.75", "6", "2.25", "3"].map((score) => scoreText(Number(score)))).toEqual(["13", "8", "6.8", "6", "2.3", "3"]);
    for (const theme of viewDemo(model).problems) expect(scoreText(theme.score)).toMatch(/^\d+(\.\d)?$/);
  });
});

describe("the brief on the page", () => {
  const html = renderToStaticMarkup(createElement(Overview, { model, filter: NONE, place: "brief" }));
  const shown = html.slice(html.indexOf("data-preview"), html.indexOf("</section>", html.indexOf("data-preview")));

  it("is formatted text: headings and quotes, with no mark of the file showing", () => {
    expect(shown).toContain("<h5");
    expect(shown).toContain("<blockquote");
    expect(shown).not.toMatch(/###|&gt; |\\\\/);
    // The text is not set in a code font.
    expect(shown).not.toContain("font-mono");
  });

  it("holds every line the downloaded file holds, without its marks", () => {
    const text = (markup: string) => markup.replace(/<[^>]+>/g, " ").replace(/&quot;|&#x27;|&amp;/g, (m) => ({ "&quot;": '"', "&#x27;": "'", "&amp;": "&" })[m]!).replace(/\s+/g, " ");
    const words = text(shown);
    for (const line of brief(model).split("\n").filter((l) => l.replace(/[#> ]/g, "") !== "").slice(0, 12)) {
      const plain = line.replace(/^#+ |^> ?/, "").replace(/^"|"$/g, "").replace(/\\(.)/g, "$1");
      expect(words, line).toContain(plain);
    }
    expect(scoreLine()).toBeTruthy();
  });
});

describe("the picture of the app on the home page", () => {
  const html = renderToStaticMarkup(createElement(Site, { model }));
  const link = html.slice(html.indexOf("data-picture-link"), html.indexOf("data-picture="));

  it("opens the demo when pressed, and stays out of the keyboard's and a screen reader's way", () => {
    const anchor = /<a [^>]*>/.exec(link)?.[0] ?? "";
    for (const part of ['href="/demo"', 'aria-hidden="true"', 'tabindex="-1"']) expect(anchor).toContain(part);
    // The picture's own parts stay inert: nothing in it is a control that does nothing.
    expect(html).toMatch(/<div data-picture="true" aria-hidden="true" inert=""/);
  });
});

describe("calls kept in a session come back into the form as they were", () => {
  // Ten turns, the least the gate takes: the interviewer asks, the customer answers, the first answer holding a removed address and a colon.
  const lines: LiveCall["lines"] = Array.from({ length: 10 }, (_, i) =>
    i % 2 === 0
      ? { id: `L${i + 1}`, speaker: "Dana Lee", role: "interviewer" as const, text: `Question ${i / 2 + 1}?` }
      : { id: `L${i + 1}`, speaker: "Noor", role: "customer" as const, text: i === 1 ? "The export keeps failing. It is [email removed] again: not good." : `Answer ${(i + 1) / 2}.` },
  );
  const sample: LiveCall[] = [{ name: "Northwind", plan: "Gold", country: "Spain", lines }];

  it("gives each call's name, plan and country, its lines one to a line, and its customer", () => {
    const [draft] = callsAsDrafts(sample);
    expect(draft).toMatchObject({ name: "Northwind", plan: "Gold", country: "Spain", speaker: "Noor" });
    expect(draft.text.split("\n")).toEqual(lines.map(({ speaker, text }) => `${speaker}: ${text}`));
  });

  it("reads back, by the same gate the form uses, as the same lines", () => {
    const [draft] = callsAsDrafts(sample);
    const again = prepareCall(draft.text, draft.speaker);
    expect(again.ok).toBe(true);
    if (!again.ok) return;
    expect(again.speaker).toBe("Noor");
    expect(again.lines.map(({ speaker, role, text }) => ({ speaker, role, text }))).toEqual(sample[0].lines.map(({ speaker, role, text }) => ({ speaker, role, text })));
  });
});
