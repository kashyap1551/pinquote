import { expect, test } from "@playwright/test";
import { DEMO, PRIVACY } from "../src/app/wording";
import { accessible } from "./helpers";

// The fixes of PQ-41, from the issues PQ-40's walk left (docs/rounds/PQ-40-issues.md, docs/rounds/PQ-41-report.md). One test each, light and
// dark, on a computer's and a phone's screen. No AI is called.

const WAYS = [DEMO.nav.themes, DEMO.nav.quotes, DEMO.nav.brief, DEMO.nav.revenue, DEMO.nav.spec, DEMO.nav.add];

// 6. "Add your calls" and Privacy had only the logo (and a "Try the demo" link) to go on by: no way to the demo's other views, or between the
// two, except Back (heuristics 3 and 4). Now they carry the demo's menu names, in its order, with the page you are on marked.
for (const scheme of ["light", "dark"] as const) {
  test(`${scheme}: Add calls and Privacy have the ways on that the demo's menu has`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
    for (const [path, here] of [["/add", DEMO.nav.add], ["/privacy", DEMO.nav.privacy]] as const) {
      await page.goto(path, { waitUntil: "networkidle" });
      const ways = page.getByRole("navigation", { name: DEMO.nav.label });
      await expect(ways.getByRole("link")).toHaveText(WAYS);
      // Privacy is in the top menu since PQ-50, and is marked there.
      await expect(page.locator('nav [aria-current="page"]')).toHaveText(here);
      // Nothing is pushed off the side of a phone's screen.
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      await accessible(page);
    }
    // From the privacy page a visitor can reach any view of the demo, and the other page, without Back.
    await page.getByRole("navigation", { name: DEMO.nav.label }).getByRole("link", { name: DEMO.nav.revenue }).click();
    await expect(page).toHaveURL(/\/demo\?view=revenue/);
    await expect(page.getByRole("heading", { level: 1, name: DEMO.nav.revenue })).toBeVisible();
  });
}

// 7. The privacy page was nine cards of small print with no short version, for the page a PM reads before deciding whether to upload
// customers' calls (heuristics 8 and 10). Now a card at the top gives five lines, each held to what a section below says
// (tests/privacySummary.test.ts); the sections are as they were.
for (const scheme of ["light", "dark"] as const) {
  test(`${scheme}: the privacy page opens with a short version`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
    await page.goto("/privacy", { waitUntil: "networkidle" });
    const summary = page.locator("[data-summary]");
    await expect(summary.getByRole("heading", { level: 2 })).toHaveText(PRIVACY.inShortTitle);
    await expect(summary.getByRole("listitem")).toHaveText(PRIVACY.inShort);
    await expect(summary).toContainText(PRIVACY.inShortNote);
    // It stands above every section, and the sections are all still there.
    const headings = page.getByRole("heading", { level: 2 });
    await expect(headings).toHaveText([PRIVACY.inShortTitle, ...PRIVACY.sections.map((section) => section.title)]);
    const [top, first] = await Promise.all([summary.boundingBox(), page.locator("main section").nth(1).boundingBox()]);
    expect(top!.y).toBeLessThan(first!.y);
    await accessible(page);
  });
}

// 8. One customer's quote stood five times in one draft, once under each claim that cites it, so a long page said little new (heuristic 8).
// Every claim still cites its quotes, and every quote is still on the page: the second time a quote comes, in reading order, it is folded
// behind "Same quote as above", with its customer, its lines and "Show in the call" in view.
for (const scheme of ["light", "dark"] as const) {
  test(`${scheme}: a quote the spec draft repeats is folded after the first time`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
    await page.goto("/demo?view=spec", { waitUntil: "networkidle" });
    const spec = page.locator("[data-spec]");
    const repeats = spec.locator("[data-repeat]");
    expect(await repeats.count(), "the prepared draft repeats at least one quote").toBeGreaterThan(0);

    // Every quote is still in the page, one blockquote for each citation, as before.
    const quotes = await spec.locator("blockquote").evaluateAll((all) => all.map((q) => ({ text: q.textContent ?? "", folded: q.closest("[data-repeat]") !== null })));
    const full = new Set<string>();
    for (const quote of quotes) {
      // A folded quote is one that stood in full earlier; a quote in full is never one that stood before.
      if (quote.folded) expect(full.has(quote.text), `folded: ${quote.text}`).toBe(true);
      else {
        expect(full.has(quote.text), `shown twice in full: ${quote.text}`).toBe(false);
        full.add(quote.text);
      }
    }

    // Folded, its words are out of sight; its customer, lines and links are not; one press opens it.
    const first = repeats.first();
    await expect(first.locator("summary")).toHaveText(DEMO.sameAbove);
    await expect(first.locator("blockquote").first()).toBeHidden();
    const row = first.locator("xpath=ancestor::li[1]");
    await expect(row.getByRole("button", { name: DEMO.showInCall }).first()).toBeVisible();
    await first.locator("summary").click();
    await expect(first.locator("blockquote").first()).toBeVisible();
    await accessible(page);
  });
}

// 9. "5 customers", "12 calls", "35 quotes" are buttons that open what they count, but looked like labels, and a phone has no hover to show
// otherwise (heuristics 6 and 4). Now a card that can be opened carries an arrow, and a card that cannot be has none.
for (const scheme of ["light", "dark"] as const) {
  test(`${scheme}: a number card that opens something shows an arrow`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
    await page.goto("/demo", { waitUntil: "networkidle" });
    const cards = page.locator("[data-card]");
    const total = await cards.count();
    expect(total).toBe(4);
    let opening = 0;
    for (let i = 0; i < total; i++) {
      const card = cards.nth(i);
      const opens = (await card.getByRole("button").count()) > 0;
      await expect(card.locator("[data-opens]")).toHaveCount(opens ? 1 : 0);
      if (opens) {
        opening += 1;
        await expect(card.locator("[data-opens]")).toBeVisible();
      }
    }
    expect(opening, "at least the calls, quotes and findings cards open something").toBeGreaterThanOrEqual(3);
    // The arrow changes nothing about the press: the card still opens what it counts.
    await page.locator('[data-card="calls"]').getByRole("button").click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await accessible(page);
  });
}
