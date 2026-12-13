import { expect, test, type Page } from "@playwright/test";
import { DEMO } from "../src/app/wording";
import { loadDemo } from "../src/demo/load";
import { viewDemo } from "../src/demo/view";

// The documents' pictures, from the production build with the invented demo data: a theme chosen beside the list, its findings in the side
// panel, a quote in its call, and the same theme opened full screen on a phone, light and dark. JPEG, to keep each small. The README's
// own two are in showcase.shot.ts. Run with `npm run pictures`; nothing here is in `npm run e2e`.

const OUT = "docs/pictures";
const view = viewDemo(loadDemo());
const fourth = view.problems[3];

const shoot = (page: Page, name: string) => page.screenshot({ path: `${OUT}/${name}.jpg`, type: "jpeg", quality: 80, animations: "disabled" });

async function chooseFourth(page: Page, scheme: "light" | "dark") {
  await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
  await page.goto("/demo", { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.locator("#themes li").filter({ hasText: fourth.name }).getByRole("button").click();
}

for (const scheme of ["light", "dark"] as const) {
  test(`${scheme}: a theme beside the list on a computer, and opened full screen on a phone`, async ({ page }, info) => {
    await chooseFourth(page, scheme);
    if (info.project.name === "phone") {
      await expect(page.getByRole("dialog", { name: DEMO.saidAbout(fourth.name), exact: true })).toBeVisible();
      await shoot(page, `phone-theme-${scheme}`);
      return;
    }
    await expect(page.getByRole("heading", { name: DEMO.saidAbout(fourth.name), exact: true })).toBeFocused();
    await shoot(page, `demo-theme-${scheme}`);

    if (scheme === "light") {
      await page.getByRole("button", { name: DEMO.seeAll(fourth.findings) }).click();
      const panel = page.getByRole("dialog", { name: fourth.name, exact: true });
      await expect(panel).toBeVisible();
      await shoot(page, "demo-findings-light");
      await panel.getByRole("button", { name: DEMO.showInCall }).first().click();
      await expect(page.getByRole("dialog", { name: /^Call with / }).locator("mark").first()).toBeInViewport();
      await shoot(page, "quote-in-call-light");
    }
  });
}

test("the home page, which is dark in both schemes", async ({ page }, info) => {
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.goto("/", { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await shoot(page, `home-${info.project.name}`);
});
