import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { DEMO, FEEDBACK } from "../src/app/wording";
import { loadDemo } from "../src/demo/load";
import { viewDemo } from "../src/demo/view";
import { FEEDBACK_KEY } from "../src/feedback/store";
import { accessible, watch } from "./helpers";

// "This is wrong" in a real browser, on the demo: mark, count, export, delete, and no request carries any of it.
// Screenshots go to screenshots/pq-10/ (not kept in git).

const [top] = viewDemo(loadDemo()).problems;
const NOTE = "invented-private-note-93";

const card = (page: Page) => page.locator("section[aria-labelledby='feedback']");

for (const theme of ["light", "dark"] as const) {
  test(`${theme}: mark a finding as wrong, export it and delete it; nothing of it is sent`, async ({ page, baseURL }, info) => {
    const shot = async (name: string) => {
      await accessible(page);
      await page.screenshot({ path: `screenshots/pq-10/${name}-${info.project.name}-${theme}.png`, animations: "disabled" });
    };
    await page.emulateMedia({ colorScheme: theme });
    const seen = watch(page, baseURL!);
    await seen.start();
    const requests: string[] = [];
    page.on("request", (request) => requests.push(`${request.method()} ${request.url()} ${request.postData() ?? ""}`));

    await page.goto("/demo", { waitUntil: "networkidle" });
    await expect(card(page).locator("[data-kept]")).toHaveText(FEEDBACK.kept(0));
    await expect(page.getByRole("button", { name: FEEDBACK.export })).toHaveCount(0);

    // Every finding has the button: the two quotes beside the list, and every finding of every theme in the Quotes view.
    const withCall = page.locator("li").filter({ hasText: DEMO.showInCall });
    await expect(page.locator("li").filter({ hasText: FEEDBACK.button })).toHaveCount(await withCall.count());
    expect(await withCall.count()).toBe(2);
    await page.goto("/demo?view=quotes", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(DEMO.nav.quotes);
    const inQuotes = page.locator("main section:not([data-theme-panel]) li").filter({ hasText: DEMO.showInCall });
    expect(await inQuotes.count()).toBe(35);
    await expect(inQuotes.filter({ hasText: FEEDBACK.button })).toHaveCount(35);
    await page.goto("/demo", { waitUntil: "networkidle" });

    await page.getByRole("button", { name: FEEDBACK.button }).first().click();
    const dialog = page.getByRole("dialog", { name: FEEDBACK.title });
    await expect(dialog.getByRole("radio")).toHaveCount(4);
    // A reason is needed.
    await dialog.getByRole("button", { name: FEEDBACK.save }).click();
    await expect(dialog).toBeVisible();
    await dialog.getByRole("radio", { name: FEEDBACK.reasons.severity }).check();
    await dialog.getByLabel(FEEDBACK.note).fill(NOTE);
    await shot("wrong-open");
    await dialog.getByRole("button", { name: FEEDBACK.save }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByText(FEEDBACK.markedShort, { exact: true })).toBeVisible();
    await expect(card(page).locator("[data-kept]")).toHaveText(FEEDBACK.kept(1));

    // It is still there after a reload, and the dialog opens as it was left.
    await page.reload({ waitUntil: "networkidle" });
    await expect(card(page).locator("[data-kept]")).toHaveText(FEEDBACK.kept(1));
    await page.getByRole("button", { name: FEEDBACK.button }).first().click();
    await expect(dialog.getByRole("radio", { name: FEEDBACK.reasons.severity })).toBeChecked();
    await expect(dialog.getByLabel(FEEDBACK.note)).toHaveValue(NOTE);
    await dialog.getByRole("button", { name: FEEDBACK.cancel }).click();

    await card(page).scrollIntoViewIfNeeded();
    await shot("export");
    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: FEEDBACK.export }).click()]);
    expect(download.suggestedFilename()).toBe(FEEDBACK.file);
    const file = JSON.parse(readFileSync(await download.path(), "utf8"));
    expect(file.marks).toHaveLength(1);
    expect(file.marks[0]).toMatchObject({ scope: "demo", reason: "severity", note: NOTE, theme: top.name });

    page.once("dialog", (confirm) => confirm.accept());
    await page.getByRole("button", { name: FEEDBACK.deleteAll }).click();
    await expect(card(page).locator("[data-kept]")).toHaveText(FEEDBACK.kept(0));
    expect(await page.evaluate((key) => localStorage.getItem(key), FEEDBACK_KEY)).toBeNull();

    expect(requests.filter((request) => request.includes(NOTE) || request.includes("severity") || !request.startsWith("GET "))).toEqual([]);
    expect(seen.outside, "requests to other hosts").toEqual([]);
    expect(seen.problems, "console errors and page errors").toEqual([]);
  });
}

test("feedback that cannot be read is deleted, and its warning goes with it", async ({ page }) => {
  await page.addInitScript((key) => localStorage.setItem(key, "not what this saves"), FEEDBACK_KEY);
  await page.goto("/demo", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: FEEDBACK.button }).first().click();
  await page.getByRole("radio", { name: FEEDBACK.reasons.quote }).check();
  await page.getByRole("button", { name: FEEDBACK.save }).click();
  await expect(card(page).getByRole("alert")).toHaveText(FEEDBACK.unreadable);

  page.once("dialog", (confirm) => confirm.accept());
  await page.getByRole("button", { name: FEEDBACK.deleteAll }).click();
  await expect(card(page).getByRole("alert")).toHaveCount(0);
  await expect(page.getByRole("button", { name: FEEDBACK.deleteAll })).toHaveCount(0);
});
