import { expect, test } from "@playwright/test";
import { DEMO } from "../src/app/wording";
import { brief, scoreLine } from "../src/demo/brief";
import { loadDemo } from "../src/demo/load";

// PQ-22, from the reviewer's walk over the live site: the score's formula, the severity line and the brief, on the
// production build of this machine.

test("the score's formula stands under the top three themes, before the others, and scores read whole or with one decimal", async ({ page }) => {
  await page.goto("/demo", { waitUntil: "networkidle" });
  const formula = page.locator("#themes").getByText(scoreLine(), { exact: true });
  await expect(formula).toBeVisible();
  const [formulaTop, moreTop] = await Promise.all([formula.evaluate((el) => el.getBoundingClientRect().top), page.locator("#more").evaluate((el) => el.getBoundingClientRect().top)]);
  expect(formulaTop).toBeLessThan(moreTop);
  const scores = await page.locator("#themes").getByText(/^Score [\d.]+$/).allInnerTexts();
  expect(scores.length).toBe(7);
  for (const score of scores) expect(score).toMatch(/^Score \d+(\.\d)?$/);
  // The severity line, as a list.
  await expect(page.locator("#themes").getByText("3 blockers, 2 major, 0 minor", { exact: true })).toBeVisible();
});

test("the brief is shown as formatted text, and the file it saves is still Markdown", async ({ page }) => {
  await page.goto("/demo?view=brief", { waitUntil: "networkidle" });
  const shown = page.locator("[data-preview]");
  await expect(shown.getByRole("heading", { name: DEMO.brief.title })).toBeVisible();
  await expect(shown.locator("blockquote").first()).toBeVisible();
  const text = await shown.innerText();
  expect(text).not.toMatch(/###|^> /m);
  expect(await shown.evaluate((el) => getComputedStyle(el).fontFamily)).not.toMatch(/mono/i);
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: DEMO.download }).click()]);
  const path = await download.path();
  const { readFileSync } = await import("node:fs");
  const file = readFileSync(path, "utf8");
  expect(file).toBe(brief(loadDemo()));
  expect(file).toContain("### 1.");
});
