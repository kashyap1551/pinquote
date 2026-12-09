import { expect, test, type Page } from "@playwright/test";
import { DEMO, HOME } from "../src/app/wording";
import { loadDemo } from "../src/demo/load";
import { viewDemo } from "../src/demo/view";

// Time to first value (PQ-16): from the home page, the clicks and the seconds to the answer ("X came up in N of M calls") and to the first
// customer quote, on a computer and on a phone. The seconds are the page's own, on this machine's production build; a person adds the time
// to read. The best and the worst of three starts are printed, the clicks are held.

const model = loadDemo();
const view = viewDemo(model);
const [top] = view.problems;

/** A customer's quote on the screen, and not behind a dialog. */
const quoteOnScreen = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll("blockquote")].some((el) => {
      const box = el.getBoundingClientRect();
      const hit = document.elementFromPoint(box.x + box.width / 2, Math.min(box.y + box.height / 2, innerHeight - 1));
      return el.checkVisibility() && box.top >= 0 && box.top < innerHeight && hit !== null && el.contains(hit);
    }),
  );

test("the answer and the first quote are a click or two from the home page", async ({ page }, info) => {
  const runs: { answer: number; quote: number; clicks: number }[] = [];
  for (let run = 0; run < 3; run++) {
    const start = Date.now();
    await page.goto("/", { waitUntil: "load" });
    let clicks = 0;
    const seconds = () => (Date.now() - start) / 1000;

    await page.getByRole("link", { name: HOME.demo }).click();
    clicks++;
    await expect(page.getByRole("heading", { level: 1, name: DEMO.cameUp(top.name, top.customers, view.calls) })).toBeInViewport({ ratio: 1 });
    const answer = seconds();

    // A computer has the theme's quotes beside the list; a phone shows them when the theme is tapped.
    if (!(await quoteOnScreen(page))) {
      await page.locator("#themes li").filter({ hasText: top.name }).getByRole("button").click();
      clicks++;
    }
    await expect.poll(() => quoteOnScreen(page)).toBe(true);
    const first = seconds();
    runs.push({ answer, quote: first, clicks });
    expect(clicks).toBeLessThanOrEqual(info.project.name === "phone" ? 2 : 1);
  }
  const seconds = (key: "answer" | "quote") => runs.map((r) => r[key]).sort((a, b) => a - b);
  console.log(`FIRSTVALUE ${JSON.stringify({ project: info.project.name, clicks: runs[0].clicks, answerSeconds: seconds("answer"), quoteSeconds: seconds("quote") })}`);
  expect(Math.max(...seconds("quote"))).toBeLessThan(10);
});
