import { test } from "@playwright/test";
import { stubRoutes } from "./states";

// PQ-41: the pictures before and after each fix, in screenshots/pq-41/<phase>/<size>-<scheme>-<name>.png (not in git; the chosen ones are
// converted to docs/walk/pq-41/). The phase is WALK_PHASE=before or after. Run with:
//   WALK_PHASE=before npx playwright test -c playwright.pictures.config.ts e2e/walk2.shot.ts
// Nothing here is in `npm run e2e`, and no AI is called.

const PHASE = process.env.WALK_PHASE ?? "after";
const SHOTS = [
  { name: "add-calls", path: "/add", full: false },
  { name: "privacy", path: "/privacy", full: false },
  { name: "privacy-whole", path: "/privacy", full: true },
  { name: "spec", path: "/demo?view=spec", full: true },
  { name: "themes", path: "/demo", full: false },
];

for (const scheme of ["light", "dark"] as const) {
  for (const shot of SHOTS) {
    test(`walk 2, ${PHASE}, ${scheme}: ${shot.name}`, async ({ page }, info) => {
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
      await stubRoutes(page);
      await page.goto(shot.path, { waitUntil: "networkidle" });
      await page.screenshot({ path: `screenshots/pq-41/${PHASE}/${info.project.name}-${scheme}-${shot.name}.png`, fullPage: shot.full, animations: "disabled" });
    });
  }
}
