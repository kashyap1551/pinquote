import { expect, test, type Locator, type Page } from "@playwright/test";
import { DEMO } from "../src/app/wording";
import { loadDemo } from "../src/demo/load";
import { themeSlugs, viewDemo } from "../src/demo/view";
import { findQuote, PART_JOIN, quoteParts } from "../src/lib/evidence/verify";
import { accessible, watch } from "./helpers";

// A click shows its result where the visitor is already looking (PQ-15): a theme opens beside the list (full screen on a phone), the number
// cards open what they count, and Themes, Quotes and Brief are views with their own address. Screenshots go to screenshots/pq-15/ (not kept in git).

const model = loadDemo();
const view = viewDemo(model);
const slugs = themeSlugs(model.themes);
const [top, , , fourth] = view.problems;

const scrollY = (page: Page) => page.evaluate(() => window.scrollY);
const row = (page: Page, name: string) => page.locator("#themes li").filter({ hasText: name }).getByRole("button");
/** Where the chosen theme is shown: beside the list on a computer, full screen on a phone. */
const surface = (page: Page, project: string, name: string) =>
  project === "phone" ? page.getByRole("dialog", { name: DEMO.saidAbout(name), exact: true }) : page.locator("main [data-theme-panel]");
const said = (where: Locator, name: string) => where.getByRole("heading", { name: DEMO.saidAbout(name), exact: true });
const address = (slug?: string) => new RegExp(slug ? `/demo\\?theme=${slug}$` : "/demo$");

async function open(page: Page) {
  await page.goto("/demo", { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
}

/** Follows a link of the side menu, which a phone folds away. */
async function menu(page: Page, project: string, label: string) {
  if (project === "phone") await page.getByRole("button", { name: DEMO.nav.menu }).click();
  await page.getByRole("navigation", { name: DEMO.nav.label }).getByRole("link", { name: label, exact: true }).click();
}

/** How many ways into the call these findings have: one for each part of each quote (PQ-50). */
const ways = (findings: typeof model.findings) => findings.reduce((sum, f) => sum + quoteParts(model.calls[f.customerId], f).length, 0);

/** The zero-tolerance gate, read from the screen: each quote shown is word for word in the call of the customer it names. */
async function quotesAreInTheirCalls(where: Locator) {
  const shown = await where.locator("li:has(blockquote)").evaluateAll((list) =>
    list.flatMap((li) => [...li.querySelectorAll("blockquote")].map((q) => ({ quote: q.textContent!, who: li.querySelector("[data-who]")?.textContent ?? "" }))),
  );
  expect(shown.length).toBeGreaterThan(0);
  for (const { quote, who } of shown) {
    const customer = model.customers.find((c) => c.name === who);
    expect(customer, `a quote with no customer named: ${quote}`).toBeDefined();
    const call = model.calls[customer!.id].filter((line) => line.role === "customer").map((line) => line.text).join("\n");
    for (const part of quote.replace(/^\s*“|”\s*$/g, "").split(PART_JOIN)) expect(findQuote(call, part), `not in ${who}'s call: ${part}`).not.toBeNull();
  }
}

test("a click on any theme shows that theme where the visitor is looking, without scrolling", async ({ page }, info) => {
  const project = info.project.name;
  // PQ-38, the cause of a failure in about 1 run in 8 on a loaded machine: a card lifts 2px under the mouse and settles back over 0.25 s
  // (globals.css, only when reduced motion is not asked for). Playwright scrolls a row into view, the card under the pointer changes, and the
  // row is not "stable" for a quarter of a second; Playwright then retries the click and scrolls again, to a different place, which this test
  // read as the page moving. The app made no scroll call of its own (logged, 40 runs under load). The lift is meant, so it is the test that
  // asks for the motion setting the stylesheet already honours.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  for (const [i, theme] of view.problems.entries()) {
    const button = row(page, theme.name);
    await button.scrollIntoViewIfNeeded();
    const before = await scrollY(page);
    await button.click();
    const where = surface(page, project, theme.name);
    await expect(said(where, theme.name), theme.name).toBeInViewport({ ratio: 1 });
    await expect(said(where, theme.name)).toBeFocused();
    expect(await scrollY(page), `${theme.name}: the page moved`).toBe(before);
    await expect(where.getByRole("heading", { name: DEMO.whoRaised(theme.name), exact: true })).toBeAttached();
    // The panel's first quote belongs to this theme, and it starts at the panel's top.
    const first = (await where.locator("blockquote").first().textContent())!.replace(/^\s*“|”\s*$/g, "");
    expect(theme.items.flatMap((f) => quoteParts(model.calls[f.customerId], f)).map((part) => part.quote), theme.name).toContain(first);
    expect(await said(where, theme.name).evaluate((heading) => heading.closest("[data-scrolls]")!.scrollTop)).toBe(0);
    await expect(button).toHaveAttribute("aria-current", "true");
    await expect(page.locator('#themes [aria-current="true"]')).toHaveCount(1);
    await expect(page).toHaveURL(address(slugs[theme.key]));
    await quotesAreInTheirCalls(where);
    if (project === "phone" && i < view.problems.length - 1) {
      await page.getByRole("button", { name: DEMO.backToThemes }).click();
      await expect(where).toBeHidden();
      await expect(button).toBeFocused();
      expect(await scrollY(page)).toBe(before);
    }
  }
});

test("the address names the theme: Back returns to the one before, and a link opens its theme", async ({ page, baseURL }, info) => {
  const project = info.project.name;
  const seen = watch(page, baseURL!);
  await seen.start();
  await open(page);
  const [, second] = view.problems;

  await row(page, second.name).click();
  await expect(page).toHaveURL(address(slugs[second.key]));
  if (project === "phone") {
    await page.goBack();
    await expect(surface(page, project, second.name)).toBeHidden();
    await expect(page).toHaveURL(address());
    await page.goForward();
    await expect(said(surface(page, project, second.name), second.name)).toBeVisible();
  } else {
    await row(page, fourth.name).click();
    await expect(said(surface(page, project, fourth.name), fourth.name)).toBeVisible();
    await page.goBack();
    await expect(said(surface(page, project, second.name), second.name)).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(address());
    await expect(said(surface(page, project, top.name), top.name)).toBeVisible();
  }

  await page.goto(`/demo?theme=${slugs[fourth.key]}`, { waitUntil: "networkidle" });
  await expect(said(surface(page, project, fourth.name), fourth.name)).toBeVisible();
  await expect(row(page, fourth.name)).toHaveAttribute("aria-current", "true");
  if (project === "phone") {
    // Closing what a link opened stays on this page.
    await page.getByRole("button", { name: DEMO.backToThemes }).click();
    await expect(page).toHaveURL(address());
    await expect(page.getByRole("dialog")).toBeHidden();
  }
  // A theme that does not exist: the top one, and nothing in the way.
  await page.goto("/demo?theme=no-such-theme", { waitUntil: "networkidle" });
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(row(page, top.name)).toHaveAttribute("aria-current", "true");

  expect(seen.outside, "requests to other hosts").toEqual([]);
  expect(seen.problems, "console errors and page errors").toEqual([]);
});

test('"See all" opens the findings in a side panel that closes by its button, Escape and Back', async ({ page }, info) => {
  const project = info.project.name;
  await open(page);
  await row(page, top.name).click();
  if (project === "phone") {
    const over = surface(page, project, top.name);
    for (const close of ["Escape", "Back"] as const) {
      await expect(over).toBeVisible();
      const box = (await over.boundingBox())!;
      expect([box.x, box.width, box.height]).toEqual([0, page.viewportSize()!.width, page.viewportSize()!.height]);
      if (close === "Escape") await page.keyboard.press("Escape");
      else await page.goBack();
      await expect(over, close).toBeHidden();
      await expect(row(page, top.name), close).toBeFocused();
      await row(page, top.name).click();
    }
  }
  const seeAll = surface(page, project, top.name).getByRole("button", { name: DEMO.seeAll(top.findings) });
  const panel = page.getByRole("dialog", { name: top.name, exact: true });

  for (const close of ["button", "Escape", "Back"] as const) {
    await seeAll.click();
    await expect(panel).toBeVisible();
    await expect(page).toHaveURL(/panel=findings/);
    const box = (await panel.boundingBox())!;
    const { width, height } = page.viewportSize()!;
    if (project === "phone") expect([box.x, box.width, box.height]).toEqual([0, width, height]);
    else {
      expect(box.width).toBeCloseTo(480, 0);
      expect(box.x + box.width).toBeCloseTo(width, 0);
    }
    await expect(panel.getByRole("button", { name: DEMO.showInCall })).toHaveCount(ways(top.items));
    await quotesAreInTheirCalls(panel);
    if (close === "button") await panel.getByRole("button", { name: DEMO.close }).click();
    else if (close === "Escape") await page.keyboard.press("Escape");
    else await page.goBack();
    await expect(panel, close).toBeHidden();
    await expect(seeAll, close).toBeFocused();
    await expect(page).toHaveURL(address(slugs[top.key]));
  }

  // The call opens over the panel, and closing it leaves the panel as it was.
  await seeAll.click();
  await panel.getByRole("button", { name: DEMO.showInCall }).first().click();
  const call = page.getByRole("dialog", { name: /^Call with / });
  await expect(call.locator("mark").first()).toBeInViewport();
  await call.getByRole("button", { name: DEMO.close }).click();
  await expect(panel).toBeVisible();
});

test("each number card opens what it counts", async ({ page }, info) => {
  const project = info.project.name;
  await open(page);
  const card = (id: string) => page.locator(`[data-card="${id}"]`).getByRole("button");

  // The customers card: the top theme, wherever the page was.
  await row(page, fourth.name).click();
  if (project === "phone") await page.getByRole("button", { name: DEMO.backToThemes }).click();
  await card("top").click();
  await expect(said(surface(page, project, top.name), top.name)).toBeFocused();
  await expect(said(surface(page, project, top.name), top.name)).toBeInViewport();
  if (project === "phone") await page.getByRole("button", { name: DEMO.backToThemes }).click();

  // The calls card: all the calls, each opening its own.
  await card("calls").click();
  const list = page.getByRole("dialog", { name: DEMO.callCount(view.calls), exact: true });
  await expect(list.getByRole("listitem").getByRole("button")).toHaveCount(view.calls);
  await list.getByRole("button", { name: DEMO.callWith(model.customers[0].name) }).click();
  const call = page.getByRole("dialog", { name: DEMO.callWith(model.customers[0].name), exact: true });
  await expect(call.locator("li[data-line]")).toHaveCount(model.calls[model.customers[0].id].length);
  await expect(call.locator("mark")).toHaveCount(0);
  await call.getByRole("button", { name: DEMO.close }).click();
  await list.getByRole("button", { name: DEMO.close }).click();
  await expect(card("calls")).toBeFocused();

  // The "In no theme" card: those findings.
  await card("ungrouped").click();
  const loose = page.getByRole("dialog", { name: DEMO.ungrouped, exact: true });
  await expect(loose.getByRole("button", { name: DEMO.showInCall })).toHaveCount(ways(view.ungrouped));
  await quotesAreInTheirCalls(loose);
  await page.keyboard.press("Escape");
  await expect(card("ungrouped")).toBeFocused();

  // The quotes card: the Quotes view.
  await card("quotes").click();
  await expect(page).toHaveURL(/\/demo\?view=quotes$/);
  await expect(page.getByRole("heading", { level: 1, name: DEMO.nav.quotes })).toBeFocused();
  expect(await scrollY(page)).toBe(0);

  // A card that counts nothing is not a button. No Free call has a finding in no theme.
  await open(page);
  await page.getByRole("button", { name: "Free", exact: true }).click();
  await expect(card("ungrouped")).toHaveCount(0);
});

test("Themes, Quotes and Brief are views, each from the top, with their own address and Back", async ({ page, baseURL }, info) => {
  const project = info.project.name;
  const seen = watch(page, baseURL!);
  await seen.start();
  await open(page);
  const h1 = page.getByRole("heading", { level: 1 });
  const themes = page.locator("#themes");
  const quotes = page.getByRole("heading", { name: DEMO.allThemes, exact: true });
  const brief = page.locator("#brief");

  await page.evaluate(() => window.scrollTo(0, 600));
  await menu(page, project, DEMO.nav.quotes);
  await expect(page).toHaveURL(/\/demo\?view=quotes$/);
  await expect(h1).toHaveText(DEMO.nav.quotes);
  await expect(h1).toBeFocused();
  expect(await scrollY(page)).toBe(0);
  await expect(quotes).toBeInViewport();
  // "Quotes" shows a quote at once: the first theme is open (PQ-16).
  await expect(page.locator("main blockquote").filter({ visible: true }).first()).toBeInViewport();
  await expect(themes).toBeHidden();
  await expect(brief).toBeHidden();
  const closed = page.locator("main details:not([open]) > summary");
  while ((await closed.count()) > 0) await closed.first().click();
  await quotesAreInTheirCalls(page.getByRole("main"));

  await menu(page, project, DEMO.nav.brief);
  await expect(page).toHaveURL(/\/demo\?view=brief$/);
  await expect(h1).toHaveText(DEMO.nav.brief);
  await expect(h1).toBeFocused();
  expect(await scrollY(page)).toBe(0);
  await expect(brief).toBeInViewport();
  await expect(quotes).toBeHidden();
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: DEMO.download }).click()]);
  expect(file.suggestedFilename()).toBe(DEMO.brief.file);

  await page.goBack();
  await expect(h1).toHaveText(DEMO.nav.quotes);
  await page.goBack();
  await expect(page).toHaveURL(address());
  await expect(themes).toBeVisible();

  await page.goto("/demo?view=brief", { waitUntil: "networkidle" });
  await expect(h1).toHaveText(DEMO.nav.brief);
  await expect(brief).toBeVisible();
  await menu(page, project, DEMO.nav.themes);
  await expect(page).toHaveURL(address());
  await expect(themes).toBeVisible();

  expect(seen.outside, "requests to other hosts").toEqual([]);
  expect(seen.problems, "console errors and page errors").toEqual([]);
});

for (const theme of ["light", "dark"] as const) {
  test(`${theme}: the new places are readable, and nothing moves for a visitor who asks for less`, async ({ page }, info) => {
    const project = info.project.name;
    await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
    const shot = (name: string) => page.screenshot({ path: `screenshots/pq-15/${name}-${project}-${theme}.png`, animations: "disabled" });
    await page.addInitScript(() => {
      const seen = window as unknown as { started: string[] };
      seen.started = [];
      for (const type of ["animationstart", "transitionrun"]) addEventListener(type, () => seen.started.push(type), true);
    });
    const still = async () => {
      expect(await page.evaluate(() => [document.getAnimations().length, ...(window as unknown as { started: string[] }).started])).toEqual([0]);
      await accessible(page);
    };
    await open(page);
    await still();

    for (const [name, chosen] of [["theme-1", top], ["theme-4", fourth]] as const) {
      await row(page, chosen.name).click();
      await expect(said(surface(page, project, chosen.name), chosen.name)).toBeVisible();
      await still();
      await shot(name);
      if (project === "phone") await page.getByRole("button", { name: DEMO.backToThemes }).click();
    }
    await row(page, fourth.name).click();
    await surface(page, project, fourth.name).getByRole("button", { name: DEMO.seeAll(fourth.findings) }).click();
    await expect(page.getByRole("dialog", { name: fourth.name, exact: true })).toBeVisible();
    await still();
    await shot("findings");

    for (const [id, name] of [["calls", DEMO.callCount(view.calls)], ["ungrouped", DEMO.ungrouped]] as const) {
      await open(page);
      await page.locator(`[data-card="${id}"]`).getByRole("button").click();
      await expect(page.getByRole("dialog", { name, exact: true })).toBeVisible();
      await still();
    }

    for (const place of ["quotes", "brief"] as const) {
      await page.goto(`/demo?view=${place}`, { waitUntil: "networkidle" });
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(DEMO.nav[place]);
      await still();
    }
  });
}

// PQ-39: a quick Back and Forward. Back closes the theme's dialog; the browser fires that dialog's "close" event a moment later, as its own task.
// When Forward has opened the dialog again by then, the event used to be taken for the visitor closing it, and the page went Back by itself:
// the Forward was lost. A phone only: beside the list, a computer has no dialog.
for (const gap of [0, 1]) {
  test(`a Back and a Forward ${gap} ms apart keep the theme open: the dialog's late close event is not the visitor closing it`, async ({ page }, info) => {
    test.skip(info.project.name !== "phone", "the theme is a dialog on a phone only");
    await page.addInitScript(() => {
      // The page's own calls to Back are counted. The test's Back goes through the browser's, kept here.
      const back = history.back.bind(history);
      Object.assign(window, { realBack: back, appBacks: 0 });
      history.back = () => {
        (window as unknown as { appBacks: number }).appBacks++;
        back();
      };
    });
    await open(page);
    const [, second] = view.problems;
    await row(page, second.name).click();
    await expect(said(surface(page, "phone", second.name), second.name)).toBeVisible();
    // Back, then Forward `gap` ms after the page has seen it, then wait for the one close event that Back's close() causes.
    await page.evaluate(
      (ms) =>
        new Promise<void>((done) => {
          const theme = document.querySelector("dialog[aria-labelledby='theme-said']")!;
          theme.addEventListener("close", () => done(), { once: true });
          window.addEventListener("popstate", () => setTimeout(() => history.forward(), ms), { once: true });
          (window as unknown as { realBack: () => void }).realBack();
        }),
      gap,
    );
    expect(await page.evaluate(() => (window as unknown as { appBacks: number }).appBacks), "the page went Back by itself").toBe(0);
    await expect(page).toHaveURL(address(slugs[second.key]));
    await expect(said(surface(page, "phone", second.name), second.name)).toBeVisible();
  });
}
