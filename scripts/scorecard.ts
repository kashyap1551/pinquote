// npx tsx scripts/scorecard.ts [part ...]: measures the production build against the bars of docs/SCORECARD.md. It needs a server that is
// already running (PINQUOTE_URL, or http://127.0.0.1:3400) with live mode off. Every request to the API is answered here: no AI is called.
// Parts: axe, widths, keyboard, targets, motion, speed, console, headers, sharing. None named: all. The result goes to screenshots/scorecard/.

import { mkdirSync, writeFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { chromium, type Browser, type BrowserContextOptions, type Page } from "@playwright/test";
import { arrive, seed, STATES, stubRoutes, type State } from "../e2e/states";
import { GROUP_PATH } from "../src/lib/business/limits";

const BASE = process.env.PINQUOTE_URL ?? "http://127.0.0.1:3400";
const OUT = "screenshots/scorecard";
const PAGES = ["/", "/example", "/report", "/demo", "/add", "/privacy"];
const COMPUTER = { viewport: { width: 1280, height: 800 } };
const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };

const wanted = process.argv.slice(2);
const on = (part: string) => wanted.length === 0 || wanted.includes(part);
const said: string[] = [];
const say = (line: string) => {
  said.push(line);
  console.log(line);
};
const heard: string[] = [];

async function open(browser: Browser, state: State, options: BrowserContextOptions, then: (page: Page) => Promise<void>) {
  const context = await browser.newContext({ baseURL: BASE, ...options });
  const page = await context.newPage();
  page.on("console", (m) => {
    // A page that is not there says so once, by its status: that is the page working.
    if ((m.type() === "error" || m.type() === "warning") && !(state.path === "/no-such-page" && m.text().includes("404"))) heard.push(`${state.name}: ${m.type()}: ${m.text().slice(0, 160)}`);
  });
  page.on("pageerror", (e) => heard.push(`${state.name}: page error: ${e.message.slice(0, 160)}`));
  try {
    await stubRoutes(page);
    await page.route(`**${GROUP_PATH}`, (route) => route.fulfill({ json: { groups: [] } }));
    await seed(page, state);
    await arrive(page, state);
    await then(page);
  } catch (error) {
    say(`  could not measure "${state.name}": ${(error as Error).message.split("\n")[0]}`);
  } finally {
    await context.close();
  }
}

async function axe(browser: Browser) {
  const found = new Map<string, Set<string>>();
  let scans = 0;
  for (const state of STATES)
    for (const options of [COMPUTER, PHONE])
      for (const colorScheme of ["light", "dark"] as const)
        await open(browser, state, { ...options, colorScheme, reducedMotion: "reduce" }, async (page) => {
          const { violations } = await new AxeBuilder({ page }).analyze();
          scans++;
          for (const v of violations) found.set(`${v.id} (${v.impact})`, (found.get(`${v.id} (${v.impact})`) ?? new Set()).add(`${state.name}, ${colorScheme}, ${options.viewport.width}`));
        });
  say(`axe: ${found.size} rules broken, in ${scans} scans of ${STATES.length} states`);
  for (const [rule, where] of found) say(`  ${rule}: ${where.size} scans, e.g. ${[...where].slice(0, 3).join(" | ")}`);
}

async function widths(browser: Browser) {
  const out: string[] = [];
  for (const width of [320, 390, 768, 1280, 1920])
    for (const state of STATES)
      await open(browser, state, { viewport: { width, height: 800 }, reducedMotion: "reduce", ...(width < 500 ? { hasTouch: true, isMobile: true } : {}) }, async (page) => {
        const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        if (extra > 0) out.push(`${state.name} at ${width}: ${extra} px wider than the screen`);
      });
  say(`widths 320 to 1920: ${out.length} states stick out`);
  out.forEach((line) => say(`  ${line}`));
}

/** Text at 200%: the browser's text size doubled, and a zoom of 200% (half the CSS pixels). */
async function zoom(browser: Browser) {
  const out: string[] = [];
  for (const state of STATES) {
    await open(browser, state, { viewport: { width: 640, height: 400 }, reducedMotion: "reduce" }, async (page) => {
      const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (extra > 0) out.push(`${state.name}, zoomed 200%: ${extra} px wider than the screen`);
    });
    await open(browser, state, { ...COMPUTER, reducedMotion: "reduce" }, async (page) => {
      // A string, so that nothing the bundler adds is missing in the page.
      const sizes = `[...document.querySelectorAll("body *")].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && e.checkVisibility()).map((e) => parseFloat(getComputedStyle(e).fontSize))`;
      const before = (await page.evaluate(sizes)) as number[];
      await page.evaluate(`document.documentElement.style.fontSize = "200%"`);
      const after = (await page.evaluate(sizes)) as number[];
      const extra = (await page.evaluate(`document.documentElement.scrollWidth - document.documentElement.clientWidth`)) as number;
      const result = { all: before.length, fixed: after.filter((size, i) => size < before[i] * 1.5).length, extra };
      if (result.fixed > 0) out.push(`${state.name}, text size 200%: ${result.fixed} of ${result.all} texts stay small`);
      if (result.extra > 0) out.push(`${state.name}, text size 200%: ${result.extra} px wider than the screen`);
    });
  }
  say(`text at 200%: ${out.length} findings`);
  out.forEach((line) => say(`  ${line}`));
}

/** Tab through each state: every stop must show a focus ring and must not lie under something else. */
async function keyboard(browser: Browser) {
  const out = new Set<string>();
  let stops = 0;
  for (const state of STATES)
    await open(browser, state, { ...COMPUTER, reducedMotion: "reduce" }, async (page) => {
      const seen = new Set<string>();
      for (let i = 0; i < 80; i++) {
        await page.keyboard.press("Tab");
        const stop = await page.evaluate(() => {
          const el = document.activeElement as HTMLElement | null;
          if (!el || el === document.body) return null;
          const style = getComputedStyle(el);
          const ring = (style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0) || style.boxShadow !== "none";
          const box = el.getBoundingClientRect();
          const at = document.elementFromPoint(box.x + Math.min(box.width / 2, 20), box.y + box.height / 2);
          const hidden = !at || !(el.contains(at) || at.contains(el) || at.closest("label")?.contains(el));
          return { name: `${el.tagName.toLowerCase()} "${(el.getAttribute("aria-label") ?? el.textContent ?? "").trim().slice(0, 40)}"`, ring, hidden, key: `${box.x},${box.y + window.scrollY},${el.tagName}` };
        });
        if (!stop) continue;
        if (seen.has(stop.key)) break;
        seen.add(stop.key);
        stops++;
        if (!stop.ring) out.add(`no focus ring: ${stop.name} (${state.name})`);
        if (stop.hidden) out.add(`focus hidden or covered: ${stop.name} (${state.name})`);
      }
    });
  say(`keyboard: ${stops} stops, ${out.size} without a visible focus or covered`);
  [...out].slice(0, 40).forEach((line) => say(`  ${line}`));
}

async function targets(browser: Browser) {
  const small = new Set<string>();
  const main = new Set<string>();
  for (const state of STATES)
    await open(browser, state, { ...PHONE, reducedMotion: "reduce" }, async (page) => {
      const found = await page.evaluate(() =>
        [...document.querySelectorAll("button, a[href], input:not([type=hidden]), select, textarea, summary")]
          .filter((el) => el.checkVisibility() && el.getBoundingClientRect().width > 1)
          .map((el) => {
            // A tick box or a choice is pressed by its label too.
            // A button may be stretched over its whole row (::after): the row is then what is pressed.
            const after = getComputedStyle(el, "::after");
            const stretched = after.position === "absolute" && after.content !== "none" && after.top === "0px" ? (el as HTMLElement).offsetParent : null;
            const box = (stretched || (el.matches("[type=checkbox], [type=radio]") && el.closest("label")) || el).getBoundingClientRect();
            const inline = getComputedStyle(el).display === "inline";
            return { name: `${el.tagName.toLowerCase()} "${(el.getAttribute("aria-label") ?? el.textContent ?? el.getAttribute("type") ?? "").trim().slice(0, 40)}"`, w: Math.round(box.width), h: Math.round(box.height), inline, main: el.matches(".k-btn, .k-btn2") };
          }),
      );
      for (const t of found) {
        if (!t.inline && (t.w < 24 || t.h < 24)) small.add(`${t.name} ${t.w}x${t.h} (${state.name})`);
        if (t.main && t.h < 44) main.add(`${t.name} ${t.w}x${t.h}`);
      }
    });
  say(`targets on a phone: ${small.size} under 24 px, ${main.size} main buttons under 44 px`);
  [...small].slice(0, 20).forEach((line) => say(`  under 24: ${line}`));
  [...main].slice(0, 30).forEach((line) => say(`  under 44: ${line}`));
}

async function motion(browser: Browser) {
  const out: string[] = [];
  for (const state of STATES)
    await open(browser, state, { ...COMPUTER, reducedMotion: "reduce" }, async (page) => {
      const moving = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running" && Number(a.effect?.getComputedTiming().duration) > 100 && (a.effect as KeyframeEffect).target?.checkVisibility()).length);
      if (moving > 0) out.push(`${state.name}: ${moving} motions still run`);
    });
  say(`less motion: ${out.length} states still move`);
  out.forEach((line) => say(`  ${line}`));
}

/** Slow phone: the processor 4 times slower, Chrome's "Slow 4G". The middle of 5 tries. */
async function speed(browser: Browser) {
  const press: Record<string, (page: Page) => Promise<void>> = {
    "/": (page) => page.locator("h1").click(),
    "/example": (page) => page.locator("[data-problem] button[aria-expanded]").first().click(),
    "/report": (page) => page.getByRole("button", { name: "Add a person" }).click(),
    "/demo": (page) => page.locator("#themes button").nth(1).click(),
    "/add": (page) => page.getByRole("button", { name: /sample/i }).first().click(),
    "/privacy": (page) => page.locator("header button").last().click(),
  };
  for (const path of PAGES) {
    const tries: { lcp: number; cls: number; inp: number }[] = [];
    for (let i = 0; i < 5; i++) {
      const context = await browser.newContext({ baseURL: BASE, ...PHONE });
      const page = await context.newPage();
      const cdp = await context.newCDPSession(page);
      await cdp.send("Network.enable");
      await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 562.5, downloadThroughput: (1.6 * 1024 * 1024 * 0.9) / 8, uploadThroughput: (750 * 1024 * 0.9) / 8 });
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      // A string, so that nothing the bundler adds is missing in the page.
      await page.addInitScript(`
        window.__seen = { lcp: 0, cls: 0, inp: 0 };
        new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__seen.lcp = e.startTime; }).observe({ type: "largest-contentful-paint", buffered: true });
        new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__seen.cls += e.value; }).observe({ type: "layout-shift", buffered: true });
        new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.interactionId) window.__seen.inp = Math.max(window.__seen.inp, e.duration); }).observe({ type: "event", buffered: true, durationThreshold: 16 });
      `);
      await page.goto(path, { waitUntil: "networkidle" });
      await page.evaluate("document.fonts.ready");
      await page.waitForTimeout(500);
      await press[path](page).catch((error: Error) => say(`  nothing to press on ${path}: ${error.message.split("\n")[0]}`));
      await page.waitForTimeout(800);
      tries.push((await page.evaluate("window.__seen")) as (typeof tries)[number]);
      await context.close();
    }
    const middle = (of: (t: (typeof tries)[number]) => number) => tries.map(of).sort((a, b) => a - b)[2];
    say(`speed ${path}: largest content ${(middle((t) => t.lcp) / 1000).toFixed(2)} s, layout jumps ${middle((t) => t.cls).toFixed(3)}, slowest reaction ${Math.round(middle((t) => t.inp))} ms`);
  }
}

async function headers() {
  const { headers: h } = await fetch(BASE);
  for (const name of ["content-security-policy", "x-frame-options", "x-content-type-options", "referrer-policy", "permissions-policy", "x-powered-by"]) say(`header ${name}: ${h.get(name) ?? "none"}`);
}

async function sharing(browser: Browser) {
  const context = await browser.newContext({ baseURL: BASE });
  const page = await context.newPage();
  for (const path of [...PAGES, "/no-such-page"]) {
    await page.goto(path);
    const meta = async (selector: string) => ((await page.locator(selector).count()) > 0 ? await page.locator(selector).first().getAttribute("content") : null);
    say(`sharing ${path}: title "${await page.title()}" | description "${((await meta('meta[name="description"]')) ?? "none").slice(0, 70)}" | picture ${(await meta('meta[property="og:image"]')) ? "yes" : "no"}`);
  }
  await context.close();
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const parts = { axe, widths, zoom, keyboard, targets, motion, speed, sharing };
  for (const [name, run] of Object.entries(parts)) if (on(name)) await run(browser);
  if (on("headers")) await headers();
  await browser.close();
  say(`console: ${heard.length} errors or warnings while measuring`);
  [...new Set(heard)].slice(0, 30).forEach((line) => say(`  ${line}`));
  writeFileSync(`${OUT}/${wanted.join("-") || "all"}.txt`, said.join("\n") + "\n");
}

void main();
