import { expect, test } from "@playwright/test";
import { WORK } from "../src/app/wording";
import { accessible } from "./helpers";

// Files that were read wrongly without a word (PQ-76). Everything in them is invented.

const text = (name: string, said: string) => ({ name, mimeType: "text/plain", buffer: Buffer.from(said) });

test("a table of several customers asks, and an email file of a mail program says how to go on", async ({ page }) => {
  await page.goto("/report");
  await page.getByLabel(WORK.description).fill("We sell ovens.\nOur team: Sales: Ana Ruiz");
  const table = "Date,Author,Message\n2026-10-01,Ana Ruiz,Hello\n2026-10-01,Harbor Foods,It broke\n2026-10-02,Bright Dental,Ours too\n2026-10-02,Ana Ruiz,Sorry";
  await page.locator('input[type="file"][multiple]').setInputFiles([text("tickets.csv", table), text("oven.eml", "Received: by x\nMIME-Version: 1.0\nFrom: Dan <d@example.org>\nSubject: Oven\n\nIt is cold.")]);
  const row = (name: string) => page.locator("[data-file]").filter({ hasText: name });
  await expect(row("oven.eml")).toContainText(WORK.problems.mail);
  await expect(row("tickets.csv")).toContainText(WORK.problems.several);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  await accessible(page);
  await row("tickets.csv").getByRole("button", { name: WORK.oneTalk }).click();
  await expect(row("tickets.csv")).not.toContainText(WORK.problems.several);
});
