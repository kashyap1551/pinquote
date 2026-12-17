import { test } from "@playwright/test";

// UX-1 (PQ-57): the hero at the computer's width and the phone's, for the reviewer: private/review/ (git-ignored). Run with:
//   npx playwright test -c playwright.pictures.config.ts e2e/hero.shot.ts
// Nothing here is in `npm run e2e`, and no AI is called.

test("the hero", async ({ page }, info) => {
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.goto("/", { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `private/review/pq-57-hero-${info.project.name}.png`, animations: "disabled" });
});
