import { readFileSync } from "node:fs";
import { expect, test, webkit, type Page } from "@playwright/test";
import { COPY, REPORT, WORK } from "../src/app/wording";
import { accessible, watch } from "./helpers";

// The report goes to another device in one file (PQ-73). Everything in the file is invented.

const FIRST = "tests/fixtures/copy-v1.json";
const json = (text: string, name = "pinquote-copy.json") => ({ name, mimeType: "application/json", buffer: Buffer.from(text) });
const open = (page: Page, file: string | ReturnType<typeof json>) => page.getByLabel(COPY.open).setInputFiles(file);
const fits = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
const numbers = async (page: Page) => [await page.locator("[data-headline]").textContent(), await page.locator("[data-problem]").first().textContent(), await page.getByText(REPORT.ownNote(3)).count()];

test("a report saved in one browser opens in another with the same counts, and its marks", async ({ page, baseURL }) => {
  const seen = watch(page, baseURL!);
  await seen.start();
  await page.goto("/report");
  await open(page, FIRST);
  await expect(page.locator("[data-headline]")).toContainText("Setup takes longer than we say");
  await expect(page.locator("[data-opened]")).toHaveText(COPY.opened(3));
  await expect(page.locator("[data-fixed]")).toHaveAttribute("data-fixed", "raised");
  await fits(page);
  await accessible(page);
  await page.emulateMedia({ colorScheme: "dark" });
  await accessible(page);
  const saved = page.waitForEvent("download");
  await page.getByRole("button", { name: COPY.save }).click();
  const file = await saved;
  expect(file.suggestedFilename()).toBe("pinquote-copy.json");
  const before = await numbers(page);

  // The other device: another browser, with nothing in it.
  const other = await webkit.launch();
  try {
    const there = await (await other.newContext({ baseURL, viewport: page.viewportSize() })).newPage();
    await there.goto("/report");
    await open(there, (await file.path())!);
    await expect(there.locator("[data-headline]")).toBeVisible();
    expect(await numbers(there)).toEqual(before);
    await there.reload();
    expect(await numbers(there)).toEqual(before);
  } finally {
    await other.close();
  }
  expect([seen.outside, seen.problems]).toEqual([[], []]);
});

test("it asks before it replaces, and a broken, newer or other file changes nothing", async ({ page }) => {
  await page.goto("/report");
  await expect(page.getByRole("button", { name: COPY.save })).toHaveCount(0);
  await page.getByLabel(WORK.description).fill("We rent boats.");
  const text = readFileSync(FIRST, "utf8");
  const files: [string, string][] = [[text.slice(0, 500), COPY.wrong.damaged], [text.replace('"version":1', '"version":9'), COPY.wrong.newer], ["Ana: hello", COPY.wrong.not_copy]];
  for (const [bad, said] of files) {
    await open(page, json(bad));
    await expect(page.getByRole("alert").filter({ hasText: said })).toBeVisible();
    await expect(page.getByLabel(WORK.description)).toHaveValue("We rent boats.");
  }
  await fits(page);
  await accessible(page);
  page.once("dialog", (dialog) => dialog.dismiss());
  await open(page, FIRST);
  await expect(page.getByLabel(WORK.description)).toHaveValue("We rent boats.");
  page.once("dialog", (dialog) => dialog.accept());
  await open(page, FIRST);
  await expect(page.locator("[data-headline]")).toBeVisible();
});

test("a file changed by hand shows no invented quote and runs nothing", async ({ page }) => {
  const file = JSON.parse(readFileSync(FIRST, "utf8"));
  file.work.read.c1.moments[0].quote = "The oven burned the shop down.";
  file.work.groups[0].title = '<img src=x onerror="document.title=1">Setup';
  await page.goto("/report");
  await open(page, json(JSON.stringify(file)));
  await expect(page.locator("[data-headline]")).toContainText("<img src=x");
  await expect(page.getByText(REPORT.leftOut(2))).toBeVisible();
  await expect(page.getByText("burned the shop down")).toHaveCount(0);
  expect(await page.locator("img[src=x]").count()).toBe(0);
});

test("when the browser has no room for the copy, what was there stays, marks too", async ({ page }) => {
  await page.goto("/report");
  await open(page, FIRST);
  await expect(page.locator("[data-headline]")).toBeVisible();
  const kept = () => page.evaluate(() => [localStorage.getItem("pinquote-report"), localStorage.getItem("pinquote-notes-own")]);
  const before = await kept();
  const file = JSON.parse(readFileSync(FIRST, "utf8"));
  Object.assign(file.work, { description: "Another business." });
  file.notes = { wrong: [], fixed: [] };
  await page.evaluate(() => {
    const real = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key: string, text: string) {
      if (text.includes("Another business.")) throw new DOMException("full", "QuotaExceededError");
      real.call(this, key, text);
    };
  });
  page.once("dialog", (dialog) => dialog.accept());
  await open(page, json(JSON.stringify(file)));
  await expect(page.getByRole("alert").filter({ hasText: COPY.wrong.no_room })).toBeVisible();
  expect(await kept()).toEqual(before);
  await expect(page.locator("[data-headline]")).toContainText("Setup takes longer than we say");
  await expect(page.locator("[data-fixed]")).toBeVisible();
});

test("a copy is not opened while another tab is reading", async ({ page, context }) => {
  const other = await context.newPage();
  await other.goto("/report");
  await other.evaluate(() => void navigator.locks.request("pinquote-report", () => new Promise(() => {})));
  await page.goto("/report");
  await open(page, FIRST);
  await expect(page.getByRole("alert").filter({ hasText: WORK.otherTab })).toBeVisible();
  await expect(page.locator("[data-headline]")).toHaveCount(0);
});
