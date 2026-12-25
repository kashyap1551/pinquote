import { expect, test } from "@playwright/test";
import { DEMO, FEEDBACK, FOOTER, HOME, LIVE, RECORDING, REPORT } from "../src/app/wording";
import { accessible, watch } from "./helpers";

// PQ-50 in a real browser: joined quotes shown in parts, one top menu, one footer, and where the access code is found. No AI is called.

const BANK = "/demo?view=quotes";
const CASE_STUDY = "https://chinmaykashyap.com/work/pinquote/case-study";

for (const [name, lines] of [
  ["Arjun", ["L20", "L22"]],
  ["Lukas", ["L32", "L34"]],
] as const) {
  test(`${name}'s bank-feed quote stands in two parts, and each opens its own line of the call`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(BANK, { waitUntil: "networkidle" });
    const bank = page.locator("details", { hasText: "Bank feed reliability issues" }).first();
    await bank.evaluate((el) => ((el as HTMLDetailsElement).open = true));
    const finding = bank.locator("li").filter({ has: page.locator("[data-who]", { hasText: name }) }).filter({ hasText: lines.join(", ") });

    await expect(finding.locator("blockquote")).toHaveCount(2);
    await expect(finding.locator("[data-between]")).toHaveText(DEMO.laterInCall);
    for (const quote of await finding.locator("blockquote").allTextContents()) expect(quote).not.toContain("…");
    const ways = finding.getByRole("button", { name: DEMO.showInCall });
    await expect(ways).toHaveCount(2);

    for (const [i, line] of lines.entries()) {
      await ways.nth(i).click();
      const call = page.getByRole("dialog", { name: DEMO.callWith(name), exact: true });
      const marked = call.locator("li:has(mark)");
      await expect(marked).toHaveCount(1);
      await expect(marked).toHaveAttribute("data-line", line);
      await expect(marked).toBeInViewport();
      // The part on the page is word for word in the line that opens.
      const part = (await finding.locator("blockquote").nth(i).textContent())!.replace(/^“|”$/g, "");
      await expect(marked.locator("mark")).toContainText(part);
      await call.getByRole("button", { name: DEMO.close }).click();
    }
    // "This is wrong" shows the same parts, not the joined words.
    await finding.getByRole("button", { name: FEEDBACK.button }).click();
    const wrong = page.getByRole("dialog", { name: FEEDBACK.title, exact: true });
    await expect(wrong.locator("blockquote")).toHaveCount(2);
    await expect(wrong.locator("[data-between]")).toHaveText(DEMO.laterInCall);
    await wrong.getByRole("button", { name: FEEDBACK.cancel }).click();
    await accessible(page);
  });
}

for (const path of ["/", "/demo", "/add", "/privacy", "/no-such-page"]) {
  test(`${path}: one top menu and the footer`, async ({ page, baseURL }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const seen = watch(page, baseURL!);
    await seen.start();
    await page.goto(path, { waitUntil: "networkidle" });

    const menu = page.getByRole("navigation", { name: HOME.menu });
    await expect(menu.getByRole("link")).toHaveText([HOME.how, DEMO.nav.privacy, HOME.github]);
    for (const link of await menu.getByRole("link").all()) await expect(link).toBeInViewport({ ratio: 1 });
    // Privacy is linked once by that name: not again in the app's own navigation or the footer.
    await expect(page.getByRole("link", { name: DEMO.nav.privacy, exact: true })).toHaveCount(1);

    const footer = page.getByRole("contentinfo");
    await expect(footer).toHaveText(`${FOOTER.by}·${FOOTER.caseStudy}${path === "/demo" ? "" : `·${REPORT.oldDemo}`}${FOOTER.early}`);
    await expect(footer.getByRole("link", { name: FOOTER.caseStudy })).toHaveAttribute("href", CASE_STUDY);
    await accessible(page);
    expect(seen.outside, "requests to other hosts").toEqual([]);
  });
}

test("How it works leads from another page to that part of the home page", async ({ page }) => {
  await page.goto("/privacy", { waitUntil: "networkidle" });
  await page.getByRole("navigation", { name: HOME.menu }).getByRole("link", { name: HOME.how }).click();
  await expect(page).toHaveURL(/\/#how$/);
  await expect(page.getByRole("heading", { level: 2, name: HOME.how })).toBeInViewport();
});

test("under each access code field on Add calls stands where the code is found", async ({ page }) => {
  await page.goto("/add", { waitUntil: "networkidle" });
  await page.getByText(RECORDING.open, { exact: true }).click();
  for (const label of [LIVE.code, RECORDING.code]) {
    await expect(page.getByLabel(label, { exact: true })).toHaveAccessibleDescription(LIVE.codeHelp);
  }
  await expect(page.locator("[data-code-help]")).toHaveText([LIVE.codeHelp, LIVE.codeHelp]);
  await expect(page.locator("[data-code-help] a").first()).toHaveAttribute("href", "mailto:contact@chinmaykashyap.com");
  await accessible(page);
});
