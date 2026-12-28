import { expect, test } from "@playwright/test";
import { REPORT } from "../src/app/wording";
import { accessible } from "./helpers";

// PQ-89: the example of an online shop, reached with one press, finished, with nothing sent anywhere. Everything in it is invented.

test("one press from the home page and one from your report, and a finished report with its closed line", async ({ page, baseURL }) => {
  const elsewhere: string[] = [];
  page.on("request", (r) => (r.method() !== "GET" || !r.url().startsWith(baseURL!)) && elsewhere.push(`${r.method()} ${r.url()}`));

  await page.goto("/report");
  await page.getByRole("link", { name: REPORT.shopExample }).click();
  await expect(page).toHaveURL(/\/example\/shop$/);

  await page.goto("/");
  await page.getByRole("link", { name: REPORT.shopExample }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(REPORT.shopHeading);
  // Said at the top that all of it is made up, the AI's answers too.
  await expect(page.getByText(REPORT.shopNote)).toBeInViewport();
  const report = page.locator("[data-report]");
  await expect(report.locator("[data-desk]")).toContainText("36 tickets");
  await expect(report.locator("[data-problem] [data-quote]").first()).toBeVisible();
  await report.locator("summary", { hasText: REPORT.onePerson }).click();
  await expect(report.locator("[data-one-person] li")).toHaveCount(1);
  await expect(page.locator("body")).not.toContainText(/INTERNAL-NOTE|Haddad|Berg\b|Nair/);
  await accessible(page);

  // A quote opens its ticket, without the note.
  await report.getByRole("button", { name: REPORT.open }).first().click();
  await expect(page.getByRole("dialog").locator("[data-line][data-marked=true]")).toBeVisible();
  await expect(page.getByRole("dialog")).not.toContainText("INTERNAL-NOTE");

  await page.goBack();
  await page.getByRole("link", { name: REPORT.otherExample }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(REPORT.exampleHeading);
  await page.getByRole("link", { name: REPORT.shopExample }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(REPORT.shopHeading);
  expect(elsewhere).toEqual([]);
});
