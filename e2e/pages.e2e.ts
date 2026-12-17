import { expect, test } from "@playwright/test";
import { FOOTER, HOME, LIVE } from "../src/app/wording";

// PQ-53: every page, at the computer's width and the phone's, carries the top menu and the footer (with its line that the site is still
// being built), and leaves a way out: the name at the top leads home, and the menu is in reach. Nothing here calls an AI.

const PAGES = ["/", "/demo", "/demo?view=quotes", "/demo?view=brief", "/demo?view=revenue", "/demo?view=spec", "/add", "/privacy", "/no-such-page"];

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
    if (path !== "/") await expect(page.locator('a[href="/"]').filter({ visible: true }).first()).toBeVisible();
  });
}

test("the landing says what the demo is, where one's own calls go, and that the site is early, in the first screen", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  const demo = page.getByRole("link", { name: HOME.demo, exact: true });
  const add = page.getByRole("link", { name: "Add calls", exact: true });
  for (const link of [demo, add]) await expect(link).toBeInViewport({ ratio: 1 });
  await expect(page.locator("[data-code-note]")).toHaveText(`${HOME.codeNote} ${LIVE.codeHelp}`);
  await expect(page.locator("[data-code-note] a")).toHaveAttribute("href", "mailto:contact@chinmaykashyap.com");
  await expect(page.locator("[data-code-note]")).toBeInViewport({ ratio: 1 });
  await expect(page.locator("[data-early-note]")).toHaveText(FOOTER.early);
  await add.click();
  await expect(page).toHaveURL(/\/add$/);
});
