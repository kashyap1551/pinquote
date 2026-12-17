import { test } from "@playwright/test";

// PQ-53: the landing page before and after the round, desktop and phone: screenshots/pq-53/<phase>/<size>-<name>.png (not part of
// `npm run e2e`; no AI is called). The phase is WALK_PHASE=before or after. Run with:
//   WALK_PHASE=before npx playwright test -c playwright.pictures.config.ts e2e/landing.shot.ts

const PHASE = process.env.WALK_PHASE ?? "after";

// The first screen is what a visitor sees in five seconds; the whole page shows the footer.
for (const [name, full] of [["first-screen", false], ["whole-page", true]] as const) {
  test(`landing, ${PHASE}: ${name}`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
    await page.goto("/", { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `screenshots/pq-53/${PHASE}/${info.project.name}-${name}.png`, fullPage: full, animations: "disabled" });
  });
}
