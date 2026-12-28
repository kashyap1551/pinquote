import { expect, test, type Page } from "@playwright/test";
import { DEMO, FOOTER, HOME, THEME, REPORT } from "../src/app/wording";
import { loadDemo } from "../src/demo/load";
import { matches, rankThemes, type Filter } from "../src/lib/insights/rank";
import { accessible, watch } from "./helpers";

// The look in a real browser: the number cards, the bars, the theme switch, the folding sidebar, and the screenshots (screenshots/pq-08/, not kept in git).

const model = loadDemo();

/** What each card must say, counted here from the data with the product's own filter and ranking, not read from the page. */
function counted(filter: Filter) {
  const ranking = rankThemes(model.themes, model.findings, model.customers, filter);
  const passing = new Set(model.customers.filter((c) => matches(c, filter)).map((c) => c.id));
  const quotes = model.findings.filter((f) => passing.has(f.customerId));
  const [top] = ranking.problems;
  return {
    heading: top ? DEMO.cameUp(top.name, top.customers, passing.size) : DEMO.heading,
    cards: [
      DEMO.customers(top?.customers ?? 0),
      DEMO.callCount(passing.size),
      DEMO.quoteCount(quotes.length),
      DEMO.findings(quotes.filter((f) => model.ungrouped.includes(f.id)).length),
    ],
  };
}

const figures = (page: Page) => page.locator("[data-card] [data-figure]");
const chip = (page: Page, group: string, name: string) => page.getByRole("group", { name: group }).getByRole("button", { name, exact: true });
const background = (page: Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);

const LIGHT = "rgb(247, 244, 252)";
const DARK = "rgb(13, 9, 18)";

test("every number card's figure equals what the code counts for the active filter", async ({ page }) => {
  await page.goto("/demo", { waitUntil: "networkidle" });
  const check = async (filter: Filter) => {
    const want = counted(filter);
    await expect(figures(page), JSON.stringify(filter)).toHaveText(want.cards);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(want.heading);
  };

  await check({});
  await chip(page, DEMO.plan, "Pro").click();
  await check({ plan: ["Pro"] });
  await chip(page, DEMO.country, "India").click();
  await check({ plan: ["Pro"], country: ["IN"] });
  await chip(page, DEMO.plan, DEMO.allPlans).click();
  await check({ country: ["IN"] });
  await chip(page, DEMO.country, DEMO.allCountries).click();
  await chip(page, DEMO.plan, "Business").click();
  await check({ plan: ["Business"] });
  await chip(page, DEMO.plan, "Business").click();
  await chip(page, DEMO.plan, "Free").click();
  await chip(page, DEMO.country, "India").click();
  await check({ plan: ["Free"], country: ["IN"] });
  await page.getByRole("button", { name: DEMO.clear }).click();
  await check({});
});

test("on the screen, each theme's bar is as long as its score, against one length for the top score", async ({ page }) => {
  await page.goto("/demo", { waitUntil: "networkidle" });
  const check = async (filter: Filter) => {
    const { problems } = rankThemes(model.themes, model.findings, model.customers, filter);
    await expect(page.locator("[data-bar]")).toHaveCount(problems.length);
    const bars = await page.locator("[data-bar]").evaluateAll((list) => list.map((bar) => ({ length: bar.getBoundingClientRect().width, track: bar.parentElement!.getBoundingClientRect().width })));
    // One track for every row: otherwise the same score would draw two lengths.
    problems.forEach((theme, i) => expect(Math.abs(bars[i].length - (bars[0].track * theme.score) / problems[0].score), `${JSON.stringify(filter)}: ${theme.name}`).toBeLessThan(1));
  };

  await check({});
  await chip(page, DEMO.plan, "Pro").click();
  await check({ plan: ["Pro"] });
  await chip(page, DEMO.country, "India").click();
  await check({ plan: ["Pro"], country: ["IN"] });
  await chip(page, DEMO.plan, DEMO.allPlans).click();
  await chip(page, DEMO.country, DEMO.allCountries).click();
  await chip(page, DEMO.plan, "Business").click();
  await check({ plan: ["Business"] });
});

test("every theme's bar sits in a track of the same width, however long a row's words are", async ({ page }) => {
  const rows = page.locator("li").filter({ has: page.locator("[data-bar]") });
  const same = async (what: string) => {
    const tracks = await page.locator("[data-bar]").evaluateAll((list) => list.map((bar) => bar.parentElement!.getBoundingClientRect().width));
    expect.soft(Math.max(...tracks) - Math.min(...tracks), `${what}: ${tracks.join(", ")}`).toBeLessThanOrEqual(0.5);
  };
  // The text node is rewritten in place, so the long words need no data of their own.
  const rewrite = (selector: string, words: string) => rows.nth(1).locator(selector).evaluate((element, text) => void (element.firstChild!.nodeValue = text), words);

  for (const filter of [{}, { plan: ["Pro"] }] as Filter[]) {
    const what = JSON.stringify(filter);
    await page.goto("/demo", { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    if (filter.plan) await chip(page, DEMO.plan, "Pro").click();
    await expect(page.locator("[data-bar]")).toHaveCount(rankThemes(model.themes, model.findings, model.customers, filter).problems.length);
    await same(`${what}, as it is`);

    await rewrite("h3 button", `${"Automated overdue reminders ".repeat(6)}${"Zahlungserinnerungseinstellungen".repeat(3)}`);
    await same(`${what}, one very long theme name`);
    // The long name wraps inside its own column: nothing of it is cut off or runs out of it.
    const spill = await rows.nth(1).locator("h3").evaluate((h3) => h3.querySelector("button")!.getBoundingClientRect().right - h3.getBoundingClientRect().right);
    expect.soft(spill, `${what}: the long name runs out of its column`).toBeLessThanOrEqual(0.5);

    await rewrite("h3 ~ p:not(.k-meta)", "1,000,000 customers");
    await same(`${what}, one very long customer count`);
  }
});

test("the switch changes light and dark, the choice is remembered, and System follows the system again", async ({ page, baseURL }) => {
  await page.emulateMedia({ colorScheme: "light" });
  const seen = watch(page, baseURL!);
  await seen.start();
  await page.goto("/demo", { waitUntil: "networkidle" });
  const button = (name: string) => page.getByRole("group", { name: THEME.label }).getByRole("button", { name, exact: true });

  await expect(button(THEME.system)).toHaveAttribute("aria-pressed", "true");
  expect(await background(page)).toBe(LIGHT);
  await button(THEME.dark).click();
  expect(await background(page)).toBe(DARK);
  await accessible(page);
  await page.reload({ waitUntil: "networkidle" });
  await expect(button(THEME.dark)).toHaveAttribute("aria-pressed", "true");
  expect(await background(page)).toBe(DARK);

  await page.emulateMedia({ colorScheme: "dark" });
  await button(THEME.light).click();
  expect(await background(page)).toBe(LIGHT);
  await accessible(page);
  // The home page is dark all the same and has no switch; back in the demo, the choice still holds.
  await page.goto("/", { waitUntil: "networkidle" });
  expect(await background(page)).toBe(DARK);
  await expect(page.getByRole("group", { name: THEME.label })).toHaveCount(0);
  await page.goto("/demo", { waitUntil: "networkidle" });
  expect(await background(page)).toBe(LIGHT);
  await button(THEME.system).click();
  expect(await background(page)).toBe(DARK);

  expect(seen.problems, "console errors and page errors").toEqual([]);
});

test("with the browser's storage blocked, the page and the switch still work", async ({ page, baseURL }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new Error("blocked");
      },
    });
  });
  const seen = watch(page, baseURL!);
  await seen.start();
  await page.goto("/demo", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: THEME.dark, exact: true }).click();
  expect(await background(page)).toBe(DARK);
  await chip(page, DEMO.plan, "Pro").click();
  await expect(page.locator("#themes").getByRole("status")).toHaveText(DEMO.counting(6, 12));
  expect(seen.problems, "console errors and page errors").toEqual([]);
});

for (const theme of ["light", "dark"] as const) {
  test(`${theme}: the home page and the demo fit a computer and a phone`, async ({ page }, info) => {
    const phone = info.project.name === "phone";
    await page.setViewportSize(phone ? { width: 375, height: 844 } : { width: 1440, height: 1000 });
    await page.emulateMedia({ colorScheme: theme });
    // The load sequence is finished and the endless motion stopped, so a picture is the page at rest.
    const shot = (name: string, fullPage = false) => page.screenshot({ path: `screenshots/pq-08/${name}-${info.project.name}-${theme}.png`, fullPage, animations: "disabled" });
    const fits = async () => expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);

    await page.goto("/", { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await accessible(page);
    await fits();
    // The picture is only a picture: the links on the page are the real ones.
    await expect(page.getByRole("link")).toHaveText([HOME.how, DEMO.nav.privacy, HOME.github, HOME.example, REPORT.tryOwn, REPORT.shopExample, "contact@chinmaykashyap.com", HOME.github, FOOTER.caseStudy, HOME.demo, DEMO.nav.add, FOOTER.caseStudy, REPORT.oldDemo]);
    await expect(page.getByRole("navigation", { name: HOME.menu }).getByRole("link", { name: HOME.github })).toHaveAttribute("href", "https://github.com/kashyap1551/pinquote");
    await shot("home");
    await shot("home-full", true);

    await page.goto("/demo", { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await accessible(page);
    await fits();
    await shot("demo");
    await shot("demo-full", true);
    await chip(page, DEMO.plan, "Pro").click();
    await shot("demo-filtered");
    await shot("demo-filtered-full", true);
    await chip(page, DEMO.plan, DEMO.allPlans).click();

    const nav = page.getByRole("navigation", { name: DEMO.nav.label });
    const menu = page.getByRole("button", { name: DEMO.nav.menu });
    if (phone) {
      // The sidebar is folded away until "Menu" is pressed, and folds again when a link is followed.
      await expect(nav).toBeHidden();
      // It stands on the glass, not on a card: the control border, not the faint one.
      await expect(menu).toHaveCSS("border-top-color", theme === "light" ? "rgb(132, 139, 152)" : "rgb(117, 108, 133)");
      await menu.click();
      await expect(menu).toHaveAttribute("aria-expanded", "true");
      await expect(nav).toBeVisible();
      await accessible(page);
      await shot("demo-menu");
      await nav.getByRole("link", { name: DEMO.nav.brief }).click();
      await expect(nav).toBeHidden();
    } else {
      await expect(menu).toBeHidden();
      await expect(nav).toBeVisible();
      await nav.getByRole("link", { name: DEMO.nav.brief }).click();
    }
    await expect(page).toHaveURL(/\?view=brief$/);
    await expect(page.locator("#brief")).toBeInViewport();
    await fits();

    // A theme's findings, and the call, fit as well.
    if (phone) await menu.click();
    await nav.getByRole("link", { name: DEMO.nav.themes }).click();
    await page.getByRole("button", { name: DEMO.seeAll(5) }).click();
    await fits();
    await page.getByRole("dialog").getByRole("button", { name: DEMO.showInCall }).first().click();
    await expect(page.getByRole("dialog", { name: /^Call with / })).toBeVisible();
    await fits();
    await shot("call");
  });
}
