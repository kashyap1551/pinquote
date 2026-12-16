import { expect, test } from "@playwright/test";
import { DEMO } from "../src/app/wording";
import { accessible } from "./helpers";

// The fixes of PQ-41, from the issues PQ-40's walk left (docs/rounds/PQ-40-issues.md, docs/rounds/PQ-41-report.md). One test each, light and
// dark, on a computer's and a phone's screen. No AI is called.

const WAYS = [DEMO.nav.themes, DEMO.nav.quotes, DEMO.nav.brief, DEMO.nav.revenue, DEMO.nav.spec, DEMO.nav.add, DEMO.nav.privacy];

// 6. "Add your calls" and Privacy had only the logo (and a "Try the demo" link) to go on by: no way to the demo's other views, or between the
// two, except Back (heuristics 3 and 4). Now they carry the demo's menu names, in its order, with the page you are on marked.
for (const scheme of ["light", "dark"] as const) {
  test(`${scheme}: Add calls and Privacy have the ways on that the demo's menu has`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
    for (const [path, here] of [["/add", DEMO.nav.add], ["/privacy", DEMO.nav.privacy]] as const) {
      await page.goto(path, { waitUntil: "networkidle" });
      const ways = page.getByRole("navigation", { name: DEMO.nav.label });
      await expect(ways.getByRole("link")).toHaveText(WAYS);
      await expect(ways.locator('[aria-current="page"]')).toHaveText(here);
      // Nothing is pushed off the side of a phone's screen.
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      await accessible(page);
    }
    // From the privacy page a visitor can reach any view of the demo, and the other page, without Back.
    await page.getByRole("navigation", { name: DEMO.nav.label }).getByRole("link", { name: DEMO.nav.revenue }).click();
    await expect(page).toHaveURL(/\/demo\?view=revenue/);
    await expect(page.getByRole("heading", { level: 1, name: DEMO.nav.revenue })).toBeVisible();
  });
}
