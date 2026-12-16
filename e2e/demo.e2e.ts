import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { DEMO, HOME } from "../src/app/wording";
import { accessible, watch } from "./helpers";

// The demo in a real browser. Screenshots go to screenshots/pq-04/ (not kept in git).

const BANK = "Bank feed reliability issues";
const REMINDERS = "Automated overdue reminders";
const CURRENCY = "Multi-currency invoicing support";

const topSection = (page: Page) => page.getByRole("region", { name: DEMO.topThree });
const topNames = (page: Page) => topSection(page).getByRole("listitem").getByRole("heading").allTextContents();

for (const theme of ["light", "dark"] as const) {
  test(`${theme}: the demo shows the top three, opens a theme, and marks the quoted lines in the call`, async ({ page, baseURL }, info) => {
    await page.emulateMedia({ colorScheme: theme });
    const seen = watch(page, baseURL!);
    await seen.start();
    const shot = (name: string) => page.screenshot({ path: `screenshots/pq-04/${name}-${info.project.name}-${theme}.png` });

    await page.goto("/demo", { waitUntil: "networkidle" });
    // From here on the page has everything: it must ask for nothing more, from us or from anyone.
    const asked: string[] = [];
    page.on("request", (request) => {
      if (!request.url().startsWith("blob:")) asked.push(request.url());
    });

    await expect(page).toHaveTitle(DEMO.pageTitle);
    await expect(page.getByText(DEMO.note(12), { exact: true })).toBeVisible();
    expect(await topNames(page)).toEqual([BANK, REMINDERS, CURRENCY]);
    const first = topSection(page).getByRole("listitem").first();
    for (const text of [DEMO.customers(5), DEMO.findings(5), "3 blockers, 2 major, 0 minor", DEMO.score("13")]) await expect(first.getByText(text, { exact: true })).toBeVisible();
    await expect(page.getByText(DEMO.scoreLine(3, 2, 1), { exact: true })).toBeVisible();
    // Inter is loaded, not only named.
    expect(await page.evaluate(async () => (await document.fonts.ready, [...document.fonts].some((f) => f.family.includes("Inter") && f.status === "loaded")))).toBe(true);
    await accessible(page);
    await shot("top");

    // By keyboard: a row shows its theme and puts the focus on its heading; "See all" there opens every finding of it.
    await first.getByRole("button", { name: BANK }).press("Enter");
    const said = page.getByRole("heading", { name: DEMO.saidAbout(BANK), exact: true }).filter({ visible: true }).last();
    await expect(said).toBeFocused();
    const where = info.project.name === "phone" ? page.getByRole("dialog", { name: DEMO.saidAbout(BANK), exact: true }) : page.locator("main [data-theme-panel]");
    await where.getByRole("button", { name: DEMO.seeAll(5) }).press("Enter");
    const bank = page.getByRole("dialog", { name: BANK, exact: true });
    // Five findings; the four that are in two parts have a way into the call for each part (PQ-50).
    await expect(bank.getByRole("button", { name: DEMO.showInCall })).toHaveCount(9);
    const arjun = bank.getByRole("listitem").filter({ hasText: "Arjun" });
    await expect(arjun.getByRole("blockquote")).toHaveCount(2);
    await expect(arjun.getByRole("blockquote").first()).toContainText("This is my biggest headache.");
    await expect(arjun.getByText("Arjun · Pro · India · Lines L20, L22")).toBeVisible();
    await accessible(page);
    await shot("theme");

    await arjun.getByRole("button", { name: DEMO.showInCall }).first().click();
    const dialog = page.getByRole("dialog", { name: DEMO.callWith("Arjun") });
    await expect(dialog).toBeVisible();
    const marked = dialog.locator("li", { has: page.locator("mark") });
    expect(await marked.evaluateAll((lines) => lines.map((line) => line.getAttribute("data-line")))).toEqual(["L20"]);
    await expect(marked.first()).toBeInViewport();
    // Only the call scrolls to the quote: the title and "Close" stay whole above it.
    expect(await dialog.evaluate((box) => [box.scrollTop, box.scrollHeight - box.clientHeight])).toEqual([0, 0]);
    await expect(dialog.getByRole("button", { name: DEMO.close })).toBeInViewport({ ratio: 1 });
    await expect(marked.first().locator("mark")).toContainText("This is my biggest headache.");
    await accessible(page);
    await shot("call");
    // The call takes the keyboard, and its focus ring is drawn inside it, where the dialog cannot cut it off.
    await page.keyboard.press("Tab");
    const scrolling = dialog.getByRole("region");
    await expect(scrolling).toBeFocused();
    await expect(scrolling).toHaveCSS("outline-style", "solid");
    await expect(scrolling).toHaveCSS("outline-offset", "-3px");
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(arjun.getByRole("button", { name: DEMO.showInCall }).first()).toBeFocused();
    // Back out to the list: the findings, and on a phone the theme under them.
    await page.keyboard.press("Escape");
    await expect(bank).toBeHidden();
    if (info.project.name === "phone") await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();
    // A pressed chip is scanned in both themes too.
    await page.getByRole("button", { name: "Pro", exact: true }).click();
    await expect(page.locator("#themes").getByRole("status")).toHaveText(DEMO.counting(6, 12));
    await accessible(page);

    expect(asked, "requests after the page was loaded").toEqual([]);
    expect(seen.outside, "requests to other hosts").toEqual([]);
    expect(seen.problems, "console errors and page errors").toEqual([]);
  });
}

test("a filter recounts, the top three change, and the brief downloads with them", async ({ page, baseURL }) => {
  const seen = watch(page, baseURL!);
  await seen.start();
  await page.goto("/demo", { waitUntil: "networkidle" });
  const asked: string[] = [];
  page.on("request", (request) => {
    if (!request.url().startsWith("blob:")) asked.push(request.url());
  });

  const download = async () => {
    const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: DEMO.download }).click()]);
    expect(file.suggestedFilename()).toBe(DEMO.brief.file);
    return readFileSync(await file.path(), "utf8");
  };

  const all = await download();
  expect(all).toContain(DEMO.note(12));
  expect(all).toContain("Filters: none.");
  expect([...all.matchAll(/^### (.+)$/gm)].map((m) => m[1])).toEqual([`1. ${BANK}`, `2. ${REMINDERS}`, `3. ${CURRENCY}`]);

  const pro = page.getByRole("button", { name: "Pro", exact: true });
  await pro.click();
  await expect(pro).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#themes").getByRole("status")).toHaveText(DEMO.counting(6, 12));
  expect(await topNames(page)).toEqual([REMINDERS, CURRENCY, BANK]);
  const bank = topSection(page).getByRole("listitem").filter({ hasText: BANK });
  await expect(bank.getByText(DEMO.customers(2), { exact: true })).toBeVisible();
  await expect(bank.getByText(DEMO.score("6"), { exact: true })).toBeVisible();
  const filtered = await download();
  expect(filtered).toContain("Filters: Plan: Pro.");
  expect([...filtered.matchAll(/^### (.+)$/gm)].map((m) => m[1])).toEqual([`1. ${REMINDERS}`, `2. ${CURRENCY}`, `3. ${BANK}`]);

  // No Free customer is in India.
  await pro.click();
  await page.getByRole("button", { name: "Free", exact: true }).click();
  await page.getByRole("button", { name: "India", exact: true }).click();
  await expect(page.getByText(DEMO.empty, { exact: true })).toBeVisible();
  await expect(page.locator("#themes").getByRole("status")).toHaveText(DEMO.counting(0, 12));
  await accessible(page);
  await page.getByRole("button", { name: DEMO.clear }).click();
  await expect(page.locator("#themes").getByRole("status")).toHaveText(DEMO.counting(12, 12));
  expect(await topNames(page)).toEqual([BANK, REMINDERS, CURRENCY]);

  expect(asked, "requests after the page was loaded").toEqual([]);
  expect(seen.outside, "requests to other hosts").toEqual([]);
  expect(seen.problems, "console errors and page errors").toEqual([]);
});

test("the home page leads to the demo", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  await page.getByRole("link", { name: HOME.demo }).click();
  await expect(page).toHaveURL(/\/demo$/);
  // The answer first (PQ-06): the heading names the top theme with its count.
  await expect(page.getByRole("heading", { level: 1, name: DEMO.cameUp(BANK, 5, 12) })).toBeVisible();
});
