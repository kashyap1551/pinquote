import { expect, test } from "@playwright/test";
import { DEMO, LIVE, RECORDING, SAMPLE } from "../src/app/wording";
import { accessible } from "./helpers";
import { arrive, seed, STATES, stubRoutes, type State } from "./states";

// The accessibility scan (PQ-34): axe on every page and state, in light and dark, on a computer's and a phone's screen. Anything of
// moderate weight or more fails. The upload's own screens and the two pages for trouble are scanned in their own tests.

const MORE: State[] = [
  ...(["quotes", "brief", "revenue", "spec"] as const).map((view) => ({ name: `add calls, the results, ${view}`, path: `/add?view=${view}`, seeded: true })),
  { name: "add calls, more calls over kept results", path: "/add?add=1", seeded: true },
  {
    name: "add calls, the upload panel",
    path: "/add",
    ready: async (page) => {
      await page.getByText(RECORDING.open, { exact: true }).click();
      await expect(page.getByLabel(RECORDING.file)).toBeVisible();
    },
  },
  {
    name: "add calls, the sample put into a call",
    path: "/add",
    ready: async (page) => {
      await page.getByRole("button", { name: SAMPLE.open }).click();
      await page.getByRole("button", { name: RECORDING.use }).click();
      await expect(page.getByRole("group", { name: LIVE.call(1), exact: true })).toBeVisible();
    },
  },
  {
    name: "demo, a theme with no spec draft",
    path: "/demo?view=spec",
    ready: async (page) => {
      await page.getByRole("button", { name: "Receipt capture speed problems", exact: true }).click();
      await expect(page.getByRole("heading", { level: 1, name: DEMO.nav.spec })).toBeVisible();
    },
  },
];

for (const state of [...STATES, ...MORE]) {
  test(`axe, light and dark: ${state.name}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
    await stubRoutes(page);
    await seed(page, state);
    await arrive(page, state);
    await accessible(page);
    await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
    await accessible(page);
  });
}
