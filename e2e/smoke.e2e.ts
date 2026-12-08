import { expect, test } from "@playwright/test";
import { HOME, UI } from "../src/app/wording";
import { accessible, watch } from "./helpers";

// Screenshots go to screenshots/pq-00/ (not kept in git).

// The home page's plum, the same for a visitor with a light setting.
const BACKGROUND = "rgb(13, 9, 18)";

for (const theme of ["light", "dark"] as const) {
  test(`${theme}: the home page shows the name and the headline`, async ({ page, baseURL }, info) => {
    await page.emulateMedia({ colorScheme: theme });
    const seen = watch(page, baseURL!);
    await seen.start();

    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page).toHaveTitle(UI.title);
    await expect(page.getByRole("banner").getByText(UI.title, { exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { level: 1, name: HOME.headline })).toBeVisible();
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe(BACKGROUND);
    await accessible(page);
    await page.screenshot({ path: `screenshots/pq-00/home-${info.project.name}-${theme}.png`, fullPage: true });

    expect(seen.outside, "requests to other hosts").toEqual([]);
    expect(seen.problems, "console errors and page errors").toEqual([]);
  });
}
