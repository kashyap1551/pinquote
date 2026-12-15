import { test } from "@playwright/test";
import { arrive, seed, STATES, stubRoutes } from "./states";

// PQ-40: a first-time visitor's walk, as pictures. Every page and state of e2e/states.ts, light and dark, on a computer's and a phone's screen,
// in screenshots/pq-40/<size>-<scheme>/ (not in git). A state with a dialog open is taken as the screen shows it; the others are the whole page.
// Run with: npx playwright test -c playwright.pictures.config.ts e2e/walk.shot.ts. Nothing here is in `npm run e2e`, and no AI is called.

const slug = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

for (const scheme of ["light", "dark"] as const) {
  STATES.forEach((state, i) => {
    test(`walk, ${scheme}: ${state.name}`, async ({ page }, info) => {
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
      await stubRoutes(page);
      await seed(page, state);
      await arrive(page, state);
      const modal = (await page.locator("dialog:modal").count()) > 0;
      const file = `screenshots/pq-40/${info.project.name}-${scheme}/${String(i + 1).padStart(2, "0")}-${slug(state.name)}.png`;
      await page.screenshot({ path: file, fullPage: !modal, animations: "disabled" });
    });
  });
}
