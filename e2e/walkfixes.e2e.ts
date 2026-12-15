import { expect, test } from "@playwright/test";
import { ASK, DEMO, LIVE, REVENUE, SPEC } from "../src/app/wording";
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

// 3. The demo has hand-written drafts for three themes but offered seven to press, and four led to "The demo has no draft for this theme"
// (heuristic 5, error prevention). Now the four say so beside their names, before they are pressed.
for (const scheme of ["light", "dark"] as const) {
  test(`${scheme}: the spec chips say which themes have no draft in the demo`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
    await page.goto("/demo?view=spec", { waitUntil: "networkidle" });
    const group = page.locator('section[aria-labelledby="spec"]').getByRole("group", { name: SPEC.choose });
    const chips = group.getByRole("button");
    const names = await chips.evaluateAll((buttons) => buttons.map((b) => b.firstChild!.textContent!.trim()));
    const drafted = new Set(model.specs.map((s) => s.theme));
    expect(drafted.size).toBeGreaterThan(0);
    expect(names.length).toBeGreaterThan(drafted.size);

    for (const name of names) {
      // The name a screen reader says stays the theme's own; the note is its description.
      const chip = group.getByRole("button", { name, exact: true });
      if (drafted.has(name)) {
        await expect(chip.locator("[data-no-draft]")).toHaveCount(0);
        await expect(chip).not.toHaveAccessibleDescription(SPEC.noDraft);
      } else {
        await expect(chip.locator("[data-no-draft]")).toHaveText(SPEC.noDraft);
        await expect(chip).toHaveAccessibleDescription(SPEC.noDraft);
      }
    }
    // The note is true: a theme marked so has nothing to show.
    const none = names.find((name) => !drafted.has(name))!;
    await group.getByRole("button", { name: none, exact: true }).click();
    await expect(page.getByText(SPEC.notPrepared)).toBeVisible();
    await accessible(page);
  });
}

// 4. Seven empty "Effort" boxes said nothing about what goes in them (the only explanation was small print under the list), and they came in
// different places along their rows, since each started where the text before it ended (heuristics 6, 10 and 4). Now one line above the list
// says it, and the boxes line up in one column.
for (const scheme of ["light", "dark"] as const) {
  test(`${scheme}: the Revenue effort boxes are explained above the list and line up`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
    await page.goto("/demo?view=revenue", { waitUntil: "networkidle" });
    const hint = page.locator("[data-effort-hint]");
    await expect(hint).toHaveText(REVENUE.effortHint);
    // It stands above the first theme, not under the last.
    const [hintTop, firstTop] = await Promise.all([hint.boundingBox(), page.locator("[data-stake]").first().boundingBox()]);
    expect(hintTop!.y).toBeLessThan(firstTop!.y);

    const boxes = page.locator('[data-stake] input[type="number"]');
    expect(await boxes.count()).toBeGreaterThan(3);
    const edges = await boxes.evaluateAll((all) => all.map((box) => Math.round(box.getBoundingClientRect().left)));
    expect(Math.max(...edges) - Math.min(...edges), `the boxes' left edges: ${edges.join(", ")}`).toBeLessThanOrEqual(1);

    // What the line promises is true: a number in a box brings its score.
    const first = page.locator("[data-stake]").first();
    await expect(first.locator("[data-rice]")).toHaveText("");
    await first.locator('input[type="number"]').fill("4");
    await expect(first.locator("[data-rice]")).toContainText("RICE");
    await accessible(page);
  });
}

// 5. The Brief's card was tagged "Markdown" and its download ended in ".md", and nothing said what that is (heuristics 2 and 10). Now a line
// under the heading says it is a plain text file any editor opens, and the download really is a ".md" file.
for (const scheme of ["light", "dark"] as const) {
  test(`${scheme}: the Brief says what its Markdown download is`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
    await page.goto("/demo?view=brief", { waitUntil: "networkidle" });
    const note = page.locator("[data-markdown-note]");
    await expect(note).toHaveText(DEMO.markdownNote);
    const [noteBox, textBox] = await Promise.all([note.boundingBox(), page.locator("[data-preview]").boundingBox()]);
    expect(noteBox!.y).toBeLessThan(textBox!.y);
    // What the line promises is true: the file is named for ".md".
    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: DEMO.download }).first().click()]);
    expect(download.suggestedFilename()).toMatch(/\.md$/);
    await accessible(page);
  });
}
