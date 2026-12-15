import { expect, test } from "@playwright/test";
import { ASK, LIVE } from "../src/app/wording";
import { loadDemo } from "../src/demo/load";
import { CALL_ONE } from "../tests/fixtures/live";
import { accessible } from "./helpers";

// The five fixes of PQ-40, found by walking the demo as a first-time product manager (docs/rounds/PQ-40-report.md). One test each, light and
// dark, on a computer's and a phone's screen. No AI is called: the demo's answers are prepared.

const model = loadDemo();

for (const scheme of ["light", "dark"] as const) {
  test.describe(scheme, () => {
    test.beforeEach(async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
    });

    // 1. The prepared answers use every call, whatever the filter. With a filter on, the card used to show a quote from a customer the page
    // was not counting, with nothing to say why (heuristic 1, visibility of system status).
    test("an example answer says it does not follow the filter, while a filter is on", async ({ page }) => {
      await page.goto("/demo", { waitUntil: "networkidle" });
      const card = page.locator("#ask");
      await expect(card.locator("[data-all-calls]")).toHaveCount(0);

      await page.getByRole("button", { name: "Free", exact: true }).click();
      const counted = Number((await page.getByText(/^Counting \d+ of \d+ calls\./).first().textContent())!.match(/Counting (\d+)/)![1]);
      expect(counted).toBeLessThan(model.customers.length);
      await expect(card.locator("[data-all-calls]")).toHaveText(ASK.allCalls(counted, model.customers.length));

      // The answer a visitor opens does cite a customer outside the filter: the note is true, not decoration.
      await card.getByRole("button", { name: model.examples[0].question }).click();
      await expect(card.locator("[data-answer]")).toBeVisible();
      const free = new Set(model.customers.filter((c) => c.tags.plan === "Free").map((c) => c.name));
      const cited = await card.locator("[data-answer] .font-medium").allTextContents();
      expect(cited.length).toBeGreaterThan(0);
      expect(cited.some((name) => !free.has(name)), "the answer cites a customer outside the Free filter").toBe(true);
      await accessible(page);

      await page.getByRole("button", { name: "Clear filters" }).click();
      await expect(card.locator("[data-all-calls]")).toHaveCount(0);
    });
  });
}

// 2. "Find the themes" is greyed out until a call, the tick and the code are there; it used to say nothing about which was missing
// (heuristics 1, 5 and 9). Now the line under it names what is still needed, and goes when nothing is.
for (const scheme of ["light", "dark"] as const) {
  test(`${scheme}: the greyed-out Find the themes button says what it is waiting for`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
    await page.goto("/add", { waitUntil: "load" });
    await page.waitForFunction(() => Object.keys(document.querySelector("body > *:not(script)")!).some((key) => key.startsWith("__react")));
    const send = page.getByRole("button", { name: LIVE.send });
    const needed = page.locator("#send-needs");
    const all = `${LIVE.stillNeeded} ${LIVE.needs.calls}, ${LIVE.needs.tick}, ${LIVE.needs.code}.`;

    await expect(send).toBeDisabled();
    await expect(needed).toHaveText(all);
    await expect(send).toHaveAccessibleDescription(all);

    await page.getByLabel(LIVE.name).fill("Northwind Traders");
    await page.getByLabel(LIVE.transcript).fill(CALL_ONE);
    await expect(needed).toHaveText(`${LIVE.stillNeeded} ${LIVE.needs.tick}, ${LIVE.needs.code}.`);

    await page.getByRole("checkbox").check();
    await expect(needed).toHaveText(`${LIVE.stillNeeded} ${LIVE.needs.code}.`);
    await accessible(page);

    await page.getByLabel(LIVE.code).fill("invented-code-0123456789");
    await expect(send).toBeEnabled();
    await expect(needed).toHaveCount(0);

    // Taking the tick back brings its line back.
    await page.getByRole("checkbox").uncheck();
    await expect(needed).toHaveText(`${LIVE.stillNeeded} ${LIVE.needs.tick}.`);
  });
}
