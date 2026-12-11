import { expect, test } from "@playwright/test";
import { DEMO, REVENUE } from "../src/app/wording";
import { accessible, watch } from "./helpers";

// Revenue at stake and RICE in a real browser: code adds up the invented table, a change recounts at once and is kept, and nothing is sent.

const BANK = "Bank feed reliability issues";

for (const theme of ["light", "dark"] as const) {
  test(`${theme}: the revenue view adds up the table, takes an effort and keeps both`, async ({ page, baseURL }, info) => {
    await page.emulateMedia({ colorScheme: theme });
    const seen = watch(page, baseURL!);
    await seen.start();
    await page.goto("/demo?view=revenue", { waitUntil: "networkidle" });
    const asked: string[] = [];
    page.on("request", (request) => {
      if (!request.url().startsWith("blob:")) asked.push(request.url());
    });

    await expect(page.getByRole("heading", { level: 1, name: DEMO.nav.revenue })).toBeVisible();
    await expect(page.getByText(REVENUE.demoNote, { exact: true })).toBeVisible();
    const bank = page.locator(`[data-stake="${BANK}"]`);
    // Tom 9,000 + Sophie 5,400 + Oskar 4,320 + Arjun 1,440 + Lukas 1,080.
    await expect(bank.locator("[data-total]")).toHaveText(REVENUE.perYear("21,240"));
    await expect(bank.getByText("Tom 9,000 + Sophie 5,400 + Oskar 4,320 + Arjun 1,440 + Lukas 1,080", { exact: true })).toBeVisible();
    await expect(bank.locator("[data-rice]")).toHaveText("");
    await accessible(page);
    await page.screenshot({ path: `screenshots/pq-27/revenue-${info.project.name}-${theme}.png`, fullPage: true });

    // Reach 5 × impact 2.6 × confidence 5 ÷ effort 2 = 32.5.
    const effort = bank.getByRole("spinbutton", { name: REVENUE.effortFor(BANK) });
    await effort.fill("2");
    await expect(bank.locator("[data-rice]")).toHaveText(REVENUE.score("32.5"));

    const table = page.getByRole("textbox", { name: REVENUE.label });
    await table.fill((await table.inputValue()).replace("Tom, Business, 9000", "Tom, Business, 10000\nZed, Pro, lots"));
    await expect(bank.locator("[data-total]")).toHaveText(REVENUE.perYear("22,240"));
    await expect(page.locator("[data-table-problems]")).toContainText("was not read");

    expect(asked, "requests after the page was loaded").toEqual([]);
    await page.reload({ waitUntil: "networkidle" });
    await expect(bank.locator("[data-total]")).toHaveText(REVENUE.perYear("22,240"));
    await expect(effort).toHaveValue("2");

    page.once("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: REVENUE.reset }).click();
    await expect(bank.locator("[data-total]")).toHaveText(REVENUE.perYear("21,240"));
    await expect(effort).toHaveValue("");
    expect(seen.outside, "requests to other hosts").toEqual([]);
    expect(seen.problems, "console errors and page errors").toEqual([]);
  });
}
