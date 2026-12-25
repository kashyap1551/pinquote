import saved from "../src/demo/rotaplum.json";
import { modelOf, type Study } from "../src/live/business";
import { expect, test, type Page } from "@playwright/test";
import { DEMO, FEEDBACK, THEME } from "../src/app/wording";
import { loadDemo } from "../src/demo/load";
import { viewDemo } from "../src/demo/view";

// The Editorial look in a real browser: what moves, that it all stops for a visitor who asks for less, how much is blurred, where the serif is
// used, and that the quote card hides none of the squares.

const [top] = viewDemo(loadDemo()).problems;

const animations = (page: Page) => page.evaluate(() => document.getAnimations().map((a) => ({ name: (a as CSSAnimation).animationName, state: a.playState, delay: a.effect?.getTiming().delay as number })));

/** Notes every animation that ever starts on the page, so that one that has already ended is not missed. */
const noteStarts = (page: Page) =>
  page.addInitScript(() => {
    const seen = window as unknown as { started: string[] };
    seen.started = [];
    addEventListener("animationstart", (event) => seen.started.push(event.animationName), true);
  });
const started = (page: Page) => page.evaluate(() => (window as unknown as { started: string[] }).started);

/** The conversations of the example's first problem: its lit squares (PQ-65). */
const lit = modelOf(saved.study as Study).top[0].conversations.length;

test("without a wish for less motion, the home page's load sequence runs, the lit squares shimmer and the quote card floats", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await noteStarts(page);
  await page.goto("/", { waitUntil: "networkidle" });

  const all = await animations(page);
  expect(all.filter((a) => a.name === "rise").map((a) => a.delay).sort((a, b) => a - b)).toEqual([0, 120, 120, 240, 240]);
  await expect.poll(async () => (await started(page)).filter((name) => name === "rise").length).toBe(5);
  const endless = all.filter((a) => a.name !== "rise" && a.state === "running").map((a) => a.name);
  expect(endless.filter((name) => name === "float")).toHaveLength(1);
  expect(endless.filter((name) => name === "shimmer")).toHaveLength(lit);
  expect(endless).toHaveLength(lit + 1);
});

test("for a visitor who asks for less motion, nothing moves on either page", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await noteStarts(page);
  await page.goto("/", { waitUntil: "networkidle" });
  expect(await animations(page)).toEqual([]);
  await page.locator(".wall-card").first().hover();
  expect(await animations(page)).toEqual([]);
  expect(await started(page)).toEqual([]);

  await page.goto("/demo", { waitUntil: "networkidle" });
  // A lifted card and an opening theme would be transitions: there are none either.
  await page.locator("[data-card]").first().hover();
  await page.getByRole("button", { name: THEME.dark, exact: true }).click();
  // "Ask your customers" and "This is wrong" (PQ-10), and the theme's side panel (PQ-15).
  await page.locator("#ask .ds-chip").first().click();
  await page.getByRole("button", { name: DEMO.seeAll(top.items.length) }).click();
  await page.getByRole("dialog").getByRole("button", { name: FEEDBACK.button }).first().click();
  expect(await animations(page)).toEqual([]);
  expect(await started(page)).toEqual([]);
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page.locator("[data-card]").first()).toHaveCSS("transform", "none");

  // Live mode's pages (PQ-09).
  for (const path of ["/add", "/privacy"]) {
    await page.goto(path, { waitUntil: "networkidle" });
    await page.locator(".k-card").first().hover();
    await page.getByRole("button", { name: THEME.dark, exact: true }).click();
    expect(await animations(page), path).toEqual([]);
    expect(await started(page), path).toEqual([]);
  }
});

test("no more than two blurred layers on a page", async ({ page }) => {
  // Every element that is drawn and blurs what is behind it, on screen or not.
  const blurred = () =>
    page.evaluate(() => [...document.querySelectorAll("*")].filter((el) => el.getClientRects().length > 0 && !["", "none"].includes(getComputedStyle(el).backdropFilter)).length);

  await page.goto("/", { waitUntil: "networkidle" });
  // The quote card.
  expect(await blurred()).toBe(1);

  await page.goto("/demo", { waitUntil: "networkidle" });
  // The sidebar.
  expect(await blurred()).toBe(1);
  await page.getByRole("button", { name: DEMO.seeAll(top.items.length) }).click();
  await page.getByRole("dialog", { name: top.name, exact: true }).getByRole("button", { name: DEMO.showInCall }).first().click();
  await expect(page.getByRole("dialog", { name: /^Call with / })).toBeVisible();
  expect(await blurred()).toBe(1);
});

test("the serif is loaded from our own site and never used under 20 px", async ({ page }) => {
  for (const path of ["/", "/demo"]) {
    await page.goto(path, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => [...document.fonts].some((font) => /instrument/i.test(font.family) && font.status === "loaded")), path).toBe(true);
    const sizes = await page.evaluate(() =>
      [...document.querySelectorAll("body *")]
        .filter((el) => /^["']?instrument/i.test(getComputedStyle(el).fontFamily) && [...el.childNodes].some((node) => node.nodeType === 3 && node.textContent!.trim()))
        .map((el) => parseFloat(getComputedStyle(el).fontSize)),
    );
    expect(sizes.length, path).toBeGreaterThanOrEqual(5);
    expect(Math.min(...sizes), path).toBeGreaterThanOrEqual(20);
  }
});

test("the quote card hides none of the squares, even at the top of its float", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [page.viewportSize()!.width, 1024, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/", { waitUntil: "networkidle" });
    const squares = await page.locator(".mosaic i").evaluateAll((list) => list.map((square) => square.getBoundingClientRect().bottom));
    const card = await page.locator("figure.glass-float").evaluate((figure) => figure.getBoundingClientRect().top);
    // The float lifts the card by 8 px at most.
    expect(card - Math.max(...squares), `at ${width} px`).toBeGreaterThanOrEqual(8);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `at ${width} px`).toBeLessThanOrEqual(width);
  }
});
