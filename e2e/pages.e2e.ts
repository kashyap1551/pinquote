import { expect, test } from "@playwright/test";
import { FOOTER, HOME, REPORT } from "../src/app/wording";

// PQ-53: every page, at the computer's width and the phone's, carries the top menu and the footer (with its line that the site is still
// being built), and leaves a way out: the name at the top leads home, and the menu is in reach. Nothing here calls an AI.

const PAGES = ["/", "/demo", "/demo?view=quotes", "/demo?view=brief", "/demo?view=revenue", "/demo?view=spec", "/add", "/example", "/example/shop", "/report", "/report/privacy", "/privacy", "/no-such-page"];

for (const path of PAGES) {
  test(`${path}: the top menu, the footer, a way home`, async ({ page }) => {
    await page.goto(path, { waitUntil: "networkidle" });
    const menu = page.getByRole("navigation", { name: HOME.menu });
    await expect(menu).toBeVisible();
    for (const label of [HOME.how, "Privacy", HOME.github]) await expect(menu.getByRole("link", { name: label })).toBeVisible();
    const footer = page.locator("footer");
    await expect(footer).toHaveCount(1);
    await expect(footer).toContainText(FOOTER.early);
    await expect(footer.getByRole("link", { name: FOOTER.caseStudy })).toBeVisible();
    // A way home that is not the browser's back button: the name, or the link of the page that was not found. The landing is home.
    // UX-1 (PQ-57): the CV is not how a code is got, on any page.
    await expect(page.locator("body")).not.toContainText(/\bCV\b/);
    if (path !== "/") await expect(page.locator('a[href="/"]').filter({ visible: true }).first()).toBeVisible();
  });
}

test("the landing's hero: the buttons in one row, one note of at most two lines (three on a phone), the early line once, the other links in one line", async ({ page }, info) => {
  await page.goto("/", { waitUntil: "networkidle" });
  const demo = page.getByRole("link", { name: HOME.example, exact: true });
  const add = page.getByRole("link", { name: REPORT.tryOwn, exact: true });
  const headline = page.getByRole("heading", { level: 1 });
  const note = page.locator("[data-code-note]");
  const early = page.locator("[data-early-note]");
  const links = page.locator("[data-hero-links]");
  // What a first-time visitor needs is in the first screen: the buttons and the note. The early line and the links may follow below it.
  for (const element of [demo, add, note]) await expect(element).toBeInViewport({ ratio: 1 });

  // All in the same moment: the page may still be sliding in.
  const elements = await Promise.all([demo, add, headline, note, early, links].map((element) => element.elementHandle()));
  const [d, a, h, n, e, l] = await page.evaluate((all) => all.map((element) => element!.getBoundingClientRect().toJSON() as DOMRect), elements);
  // The same height, the first aligned with the headline.
  expect(d!.height).toBeCloseTo(a!.height, 2);
  expect(Math.abs(d!.x - h!.x)).toBeLessThanOrEqual(1);
  if (info.project.name === "phone") {
    // One under the other, each as wide as the column.
    expect(a!.y).toBeGreaterThan(d!.y + d!.height - 1);
    expect(d!.x).toBe(a!.x);
    expect(d!.width).toBeCloseTo(a!.width, 2);
    expect(d!.width).toBeGreaterThan(300);
  } else {
    // One row: the same top, side by side.
    expect(a!.y).toBeCloseTo(d!.y, 2);
    expect(a!.x).toBeGreaterThan(d!.x + d!.width - 1);
  }
  // The note follows them, in no more than two lines on a desktop and three on a phone (the address cannot be broken, so at 390 px
  // the sentence honestly needs three); then the early line, then the links in one line.
  expect(n!.y).toBeGreaterThan(Math.max(d!.y, a!.y) + d!.height - 1);
  const lineHeight = await note.evaluate((el) => parseFloat(getComputedStyle(el).lineHeight));
  const mostLines = info.project.name === "phone" ? 3 : 2;
  expect(n!.height, "lines of the note").toBeLessThanOrEqual(mostLines * lineHeight + 0.5);
  expect(e!.y).toBeGreaterThan(n!.y + n!.height - 1);
  expect(l!.y).toBeGreaterThan(e!.y + e!.height - 1);
  // Both in the same moment: the page may still be sliding in.
  const [first, second] = await links.getByRole("link").evaluateAll((all) => all.map((link) => link.getBoundingClientRect().y));
  expect(first).toBeCloseTo(second, 1);

  await expect(note).toHaveText(HOME.exampleNote);
  await expect(page.locator("[data-code-note] a")).toHaveAttribute("href", "mailto:contact@chinmaykashyap.com");
  await expect(early).toHaveText(FOOTER.early);
  // The line that the site is early: once under the note and once in the footer, nowhere else.
  await expect(page.getByText(FOOTER.early, { exact: true })).toHaveCount(2);
  await expect(links.getByRole("link")).toHaveText([HOME.github, FOOTER.caseStudy]);
  await add.click();
  await expect(page).toHaveURL(/\/report$/);
});
