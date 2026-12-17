import { expect, test, type Page } from "@playwright/test";
import { DEMO, REVENUE } from "../src/app/wording";
import { loadDemo } from "../src/demo/load";
import { viewDemo } from "../src/demo/view";

// The showcase pictures (SHOWCASE-1): the demo in the light theme, sharp enough to show large. PNG under fixed names.
// Run with `npm run pictures -- showcase`.

const OUT = "docs/pictures/showcase";
const [top] = viewDemo(loadDemo()).problems;

async function open(page: Page, path: string) {
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.goto(path, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
}

const shoot = (page: Page, name: string) => page.screenshot({ path: `${OUT}/${name}.png`, animations: "disabled" });

test.describe("computer", () => {
  test.skip(({ isMobile }) => isMobile, "taken once, by the desktop project");
  test.use({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });

  test("the main screen", async ({ page }) => {
    await open(page, "/demo");
    await page.locator("#themes li").filter({ hasText: top.name }).getByRole("button").click();
    await expect(page.getByRole("heading", { name: DEMO.saidAbout(top.name), exact: true })).toBeVisible();
    await page.evaluate(() => {
      (document.activeElement as HTMLElement | null)?.blur();
      window.scrollTo(0, 12); // the last theme row whole
    });
    await shoot(page, "desktop-hero");
  });

  // PQ-54: the first picture of the README, in place of the framed mockup, which still showed the screens before PQ-50.
  test("the home page", async ({ page }) => {
    await open(page, "/");
    await expect(page.locator("[data-code-note]")).toBeVisible();
    // One pixel to a point: at 2x the gradients make a PNG of 1.7 MB, over the README's limit of 1 MB.
    await page.screenshot({ path: `${OUT}/desktop-home.png`, animations: "disabled", scale: "css" });
  });

  test("revenue at stake, with an effort typed for every theme", async ({ page }) => {
    await open(page, "/demo?view=revenue");
    for (const [i, theme] of viewDemo(loadDemo()).problems.entries()) {
      const effort = ["3", "2", "5", "4", "1"][i % 5];
      await page.getByRole("spinbutton", { name: REVENUE.effortFor(theme.name) }).fill(effort);
      await expect(page.locator(`[data-stake="${theme.name}"] [data-rice]`)).not.toHaveText("");
    }
    await page.evaluate(() => {
      (document.activeElement as HTMLElement | null)?.blur();
      window.scrollTo(0, 0);
    });
    await shoot(page, "desktop-new");
  });
});

test.describe("phone", () => {
  test.skip(({ isMobile }) => !isMobile, "taken once, by the phone project");
  test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 });

  test("the main screen", async ({ page }) => {
    await open(page, "/demo");
    await expect(page.locator("#themes li").first()).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, 13)); // the plan buttons whole at the bottom edge
    await shoot(page, "phone");
  });
});
