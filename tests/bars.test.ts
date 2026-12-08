import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Overview, type Selected } from "../src/app/demo/Overview";
import { loadDemo } from "../src/demo/load";
import { rankThemes } from "../src/lib/insights/rank";

// Each theme's bar is the score that ranks it, as a share of the top score. Checked on the page's own markup, for every filter its chips can make.

const model = loadDemo();
const subsets = (values: string[]) => values.reduce<string[][]>((all, value) => [...all, ...all.map((set) => [...set, value])], [[]]);
const filters: Selected[] = subsets([...new Set(model.customers.map((c) => c.tags.plan))]).flatMap((plan) => subsets(Object.keys(model.countries)).map((country) => ({ plan, country })));

/** The bars as drawn: each one's theme and its length in percent. */
const drawn = (filter: Selected) =>
  [...renderToStaticMarkup(createElement(Overview, { model, filter })).matchAll(/data-bar="([^"]*)" class="[^"]*" style="width:([^"%]+)%"/g)].map((m) => ({ theme: m[1], width: Number(m[2]) }));

describe("the themes' bars", () => {
  it("are in score order, longest first, and as long as their score, for every filter in the demo", { timeout: 120_000 }, () => {
    let compared = 0;
    for (const filter of filters) {
      const where = JSON.stringify(filter);
      const { problems } = rankThemes(model.themes, model.findings, model.customers, filter);
      const bars = drawn(filter);
      expect(bars.map((bar) => bar.theme), where).toEqual(problems.map((t) => t.name));
      problems.forEach((theme, i) => expect(bars[i].width, `${where}: ${theme.name}`).toBeCloseTo((100 * theme.score) / problems[0].score, 6));
      expect([...bars].sort((a, b) => b.width - a.width), where).toEqual(bars);
      compared += bars.length;
    }
    // Every set of plans with every set of countries, and the bars were really found.
    expect(filters.length).toBe(2 ** 3 * 2 ** Object.keys(model.countries).length);
    expect(compared).toBeGreaterThan(filters.length);
  });

  // All calls: 13, 8, 8, 6.75, 6, 3, 3 (tests/demo.test.ts). The customers are 5, 4, 4, 3, 3, 3, 3, which would draw 100, 80, 80, 60...
  it("draws the saved data's scores", () => {
    expect(drawn({ plan: [], country: [] }).map((bar) => Math.round(bar.width))).toEqual([100, 62, 62, 52, 46, 23, 23]);
  });
});
