import { expect, test, type Page } from "@playwright/test";
import { PROBLEM } from "../src/app/wording";
import { accessible } from "./helpers";

// The two pages for trouble: an address with no page, and a page that breaks. Screenshots go to screenshots/pq-11/ (not kept in git).

for (const theme of ["light", "dark"] as const) {
  const shot = (page: Page, project: string, name: string) => page.screenshot({ path: `screenshots/pq-11/${name}-${project}-${theme}.png`, animations: "disabled" });

  test(`${theme}: an address with no page says so, and leads back`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: theme });
    const response = await page.goto("/no-such-page", { waitUntil: "networkidle" });
    expect(response!.status()).toBe(404);
    await expect(page).toHaveTitle(PROBLEM.notFoundTitle);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(PROBLEM.notFound);
    await accessible(page);
    await shot(page, info.project.name, "not-found");
    await page.getByRole("link", { name: PROBLEM.demo }).click();
    await expect(page).toHaveURL(/\/demo$/);
  });

  test(`${theme}: a page that breaks says so, shows nothing of the error, and can be tried again`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: theme });
    // Opening the "This is wrong" dialog is made to fail, once the page is up.
    await page.addInitScript(() => {
      HTMLDialogElement.prototype.showModal = () => {
        throw new Error("invented-failure-for-the-test");
      };
    });
    await page.goto("/demo", { waitUntil: "networkidle" });
    const first = page.getByRole("heading", { level: 1 });
    const title = await first.textContent();
    await page.getByRole("button", { name: "This is wrong" }).first().click();
    await expect(first).toHaveText(PROBLEM.broken);
    await expect(page.locator("body")).not.toContainText("invented-failure-for-the-test");
    await accessible(page);
    await shot(page, info.project.name, "broken");
    await page.getByRole("button", { name: PROBLEM.retry }).click();
    await expect(first).toHaveText(title!);
  });
}
