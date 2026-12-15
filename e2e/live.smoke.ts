import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator } from "@playwright/test";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { DEMO, HOME, LIVE as CALLS, RECORDING, SAMPLE } from "../src/app/wording";
import { loadDemo } from "../src/demo/load";
import { themeSlugs, viewDemo } from "../src/demo/view";
import type { Check, Level } from "../scripts/smokeVerdict";
import { settled } from "./helpers";

// `npm run smoke:live` (PQ-18): a read-only walk over the live site in a headless browser, at 1440 by 900 and 390 by 844. Nothing is
// typed, no access code is entered and no call is sent: every request to the live site that is not a plain GET of a page or a file is
// stopped by the browser and counted. The local production build is opened beside it, to compare the words and the time to first value.
// Results go to screenshots/pq-18/ (not kept in git); scripts/smokeLive.ts reads them and prints the verdict.

const LIVE = "https://pinquote.vercel.app";
const OUT = "screenshots/pq-18";
const model = loadDemo();
const view = viewDemo(model);
const slugs = themeSlugs(model.themes);
const [top] = view.problems;

const SIZES = { desktop: { width: 1440, height: 900 }, phone: { width: 390, height: 844 } } as const;

const PAGES = [
  { name: "home", path: "/" },
  { name: "demo", path: "/demo" },
  { name: "demo-quotes", path: "/demo?view=quotes" },
  { name: "demo-brief", path: "/demo?view=brief" },
  { name: "demo-revenue", path: "/demo?view=revenue" },
  { name: "demo-spec", path: "/demo?view=spec" },
  ...view.problems.map((theme, i) => ({ name: `demo-theme-${i + 1}`, path: `/demo?theme=${slugs[theme.key]}` })),
  { name: "add", path: "/add" },
  { name: "privacy", path: "/privacy" },
];

test("the live site, read only", async ({ browser, baseURL }, info) => {
  const project = info.project.name as keyof typeof SIZES;
  const context = await browser.newContext({
    viewport: SIZES[project],
    hasTouch: project === "phone",
    isMobile: project === "phone",
    reducedMotion: "no-preference",
  });
  const page = await context.newPage();
  mkdirSync(OUT, { recursive: true });

  const checks: Check[] = [];
  const check = async (id: string, level: Level, run: () => Promise<string | void>) => {
    try {
      checks.push({ project, id, ok: true, level, detail: (await run()) ?? "" });
    } catch (error) {
      checks.push({ project, id, ok: false, level, detail: String(error instanceof Error ? error.message : error).split("\n").slice(0, 4).join(" ").slice(0, 400) });
    }
  };

  // Read only: the live site is asked for pages and files, with GET, and for nothing under /api/.
  const stopped: string[] = [];
  await context.route(`${LIVE}/**`, (route) => {
    const request = route.request();
    if (request.method() === "GET" && !new URL(request.url()).pathname.startsWith("/api/")) return route.continue();
    stopped.push(`${request.method()} ${request.url()}`);
    return route.abort();
  });

  // What the live pages say to the console and to the network: those of other hosts are third-party noise, listed and not counted.
  const own = new URL(LIVE).host;
  let watching = false;
  let consoleErrors: string[] = [];
  let badRequests: string[] = [];
  const ignored = new Set<string>();
  page.on("console", (m) => {
    if (!watching || m.type() !== "error") return;
    const from = m.location().url;
    if (from && new URL(from).host !== own) ignored.add(`${new URL(from).host}: ${m.text().slice(0, 100)}`);
    else consoleErrors.push(m.text().slice(0, 200));
  });
  page.on("pageerror", (e) => watching && consoleErrors.push(`page error: ${e.message.slice(0, 200)}`));
  page.on("requestfailed", (r) => watching && r.url().startsWith(LIVE) && badRequests.push(`${r.url()} (${r.failure()?.errorText})`));
  page.on("response", (r) => watching && r.url().startsWith(LIVE) && r.status() >= 400 && badRequests.push(`${r.url()} (${r.status()})`));

  const settle = async () => {
    await page.waitForLoadState("networkidle");
    await page.evaluate(() => document.fonts.ready);
    await settled(page);
  };
  const textOf = async () => (await page.locator("body").innerText()).replace(/\s+/g, " ").trim();

  // 1, 4, 5: each page: it loads, its console and network are clean, axe finds nothing serious, and its words are the local build's.
  for (const { name, path } of PAGES) {
    consoleErrors = [];
    badRequests = [];
    let status = 0;
    watching = true;
    await check(`load ${path}`, "blocker", async () => {
      const response = await page.goto(`${LIVE}${path}`, { waitUntil: "networkidle" });
      status = response?.status() ?? 0;
      await settle();
      expect(status, "status").toBe(200);
      return "status 200";
    });
    watching = false;
    await page.screenshot({ path: `${OUT}/${project}-${name}.png` });
    await check(`console and network ${path}`, "fix", async () => {
      expect([...consoleErrors, ...badRequests], "console errors and failed requests to the site's own host").toEqual([]);
    });
    await check(`axe ${path}`, "fix", async () => {
      const bad = (await new AxeBuilder({ page }).analyze()).violations.filter((v) => v.impact === "serious" || v.impact === "critical");
      expect(bad.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), "scrolls sideways").toBeLessThanOrEqual(SIZES[project].width);
    });
    const live = await textOf();
    await page.goto(`${baseURL}${path}`, { waitUntil: "networkidle" });
    await settle();
    const local = await textOf();
    await check(`same words ${path}`, "fix", async () => {
      if (live === local) return `${live.length} characters, the same`;
      let i = 0;
      while (i < live.length && live[i] === local[i]) i++;
      throw new Error(`differs at character ${i}: live "${live.slice(Math.max(0, i - 30), i + 50)}" local "${local.slice(Math.max(0, i - 30), i + 50)}"`);
    });
  }

  // 2: the core flow on the live site: the clicks the browser tests make locally, each with its result in view.
  const menu = async (label: string) => {
    if (project === "phone") await page.getByRole("button", { name: DEMO.nav.menu }).click();
    await page.getByRole("navigation", { name: DEMO.nav.label }).getByRole("link", { name: label, exact: true }).click();
  };
  const where = (name: string): Locator =>
    project === "phone" ? page.getByRole("dialog", { name: DEMO.saidAbout(name), exact: true }) : page.locator("main [data-theme-panel]");

  await check("flow: home, then Try the demo shows the answer", "blocker", async () => {
    await page.goto(`${LIVE}/`, { waitUntil: "networkidle" });
    await page.getByRole("link", { name: HOME.demo }).click();
    await expect(page.getByRole("heading", { level: 1, name: DEMO.cameUp(top.name, top.customers, view.calls) })).toBeInViewport({ ratio: 1 });
  });

  let moved = 0;
  for (const [i, theme] of view.problems.entries()) {
    await check(`flow: theme ${i + 1} (${theme.name}) opens its quotes in view`, "blocker", async () => {
      await page.goto(`${LIVE}/demo`, { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);
      const row = page.locator("#themes li").filter({ hasText: theme.name }).getByRole("button");
      await row.scrollIntoViewIfNeeded();
      const before = await page.evaluate(() => window.scrollY);
      await row.click();
      const panel = where(theme.name);
      const heading = panel.getByRole("heading", { name: DEMO.saidAbout(theme.name), exact: true });
      await expect(heading).toBeInViewport({ ratio: 1 });
      await expect(heading).toBeFocused();
      await expect(panel.locator("blockquote").first()).toBeInViewport();
      if ((await page.evaluate(() => window.scrollY)) !== before) moved++;
    });
    await check(`flow: theme ${i + 1}: "Show in the call" opens the call with the line marked in view`, "blocker", async () => {
      const panel = where(theme.name);
      await panel.getByRole("button", { name: DEMO.showInCall }).first().click();
      const call = page.getByRole("dialog", { name: /^Call with / });
      await expect(call.locator("mark").first()).toBeInViewport();
      if (i === 0) await page.screenshot({ path: `${OUT}/${project}-call.png` });
      await call.getByRole("button", { name: DEMO.close }).click();
      await expect(call).toBeHidden();
    });
    await check(`flow: theme ${i + 1}: the findings panel opens in view`, "blocker", async () => {
      await where(theme.name).getByRole("button", { name: DEMO.seeAll(theme.findings) }).click();
      const findings = page.getByRole("dialog", { name: theme.name, exact: true });
      await expect(findings).toBeVisible();
      await expect(findings.getByRole("button", { name: DEMO.showInCall }).first()).toBeInViewport();
      if (i === 0) {
        await page.screenshot({ path: `${OUT}/${project}-findings.png` });
        const bad = (await new AxeBuilder({ page }).analyze()).violations.filter((v) => v.impact === "serious" || v.impact === "critical");
        if (bad.length > 0) throw new Error(`axe, panel open: ${bad.map((v) => v.id).join(", ")}`);
      }
      await findings.getByRole("button", { name: DEMO.close }).click();
      await expect(findings).toBeHidden();
    });
  }
  checks.push({
    project,
    id: "note: page movement on a theme click",
    ok: moved === 0,
    level: "note",
    detail: `${moved} of ${view.problems.length} theme clicks moved the page (PQ-17 report: an intermittent jump that was not explained)`,
  });

  await check("flow: Quotes, Brief, Revenue, Spec and Themes each open with their own address and heading in view", "blocker", async () => {
    await page.goto(`${LIVE}/demo`, { waitUntil: "networkidle" });
    for (const place of ["quotes", "brief", "revenue", "spec", "themes"] as const) {
      await menu(DEMO.nav[place]);
      await expect(page).toHaveURL(place === "themes" ? /\/demo$/ : new RegExp(`/demo\\?view=${place}$`));
      // The Themes view's heading is its answer, and the others' are their names.
      const name = place === "themes" ? DEMO.cameUp(top.name, top.customers, view.calls) : DEMO.nav[place];
      await expect(page.getByRole("heading", { level: 1, name })).toBeInViewport();
    }
  });
  await check("flow: a number card opens what it counts", "blocker", async () => {
    await page.goto(`${LIVE}/demo`, { waitUntil: "networkidle" });
    await page.locator('[data-card="calls"]').getByRole("button").click();
    const list = page.getByRole("dialog", { name: DEMO.callCount(view.calls), exact: true });
    await expect(list.getByRole("listitem").getByRole("button")).toHaveCount(view.calls);
    await list.getByRole("button", { name: DEMO.close }).click();
    await expect(list).toBeHidden();
  });
  await check("flow: the sample recording plays, goes into a call, and nothing can be sent", "blocker", async () => {
    await page.goto(`${LIVE}/add`, { waitUntil: "networkidle" });
    await page.getByRole("button", { name: SAMPLE.open }).click();
    await expect(page.getByRole("heading", { name: RECORDING.heading })).toBeFocused();
    const player = page.getByLabel(SAMPLE.player);
    await player.evaluate((audio: HTMLAudioElement) => audio.play());
    await expect.poll(() => player.evaluate((audio: HTMLAudioElement) => audio.currentTime)).toBeGreaterThan(0);
    const seconds = await player.evaluate((audio: HTMLAudioElement) => audio.duration);
    await page.screenshot({ path: `${OUT}/${project}-sample.png` });
    const served = await (await page.request.get(`${LIVE}/sample-recording.m4a`)).body();
    expect(served.equals(readFileSync("public/sample-recording.m4a")), "the file served is the repository's").toBe(true);
    await page.getByRole("button", { name: RECORDING.use }).click();
    await expect(page.getByRole("status").filter({ hasText: SAMPLE.added })).toBeInViewport();
    await expect(page.getByRole("button", { name: CALLS.send })).toBeDisabled();
    return `${seconds.toFixed(1)} seconds, ${served.length} bytes, the same file as in the repository`;
  });
  await check("flow: the live site was asked for nothing but pages and files (read only)", "blocker", async () => {
    expect(stopped, "requests the browser stopped").toEqual([]);
  });

  // 3: the time to first value, from the home page to the answer and to the first quote: live and local, best and worst of three.
  const firstValue = async (base: string) => {
    const runs: { answer: number; quote: number; clicks: number }[] = [];
    for (let run = 0; run < 3; run++) {
      const start = Date.now();
      await page.goto(`${base}/`, { waitUntil: "load" });
      let clicks = 0;
      const seconds = () => (Date.now() - start) / 1000;
      await page.getByRole("link", { name: HOME.demo }).click();
      clicks++;
      await expect(page.getByRole("heading", { level: 1, name: DEMO.cameUp(top.name, top.customers, view.calls) })).toBeInViewport({ ratio: 1 });
      const answer = seconds();
      // A computer has the theme's quotes beside the list at once; a phone shows them when the theme is tapped. A customer's quote is
      // on the screen when it is inside the viewport and nothing covers it.
      const quoteOnScreen = () =>
        page.evaluate(() =>
          [...document.querySelectorAll("blockquote")].some((el) => {
            const box = el.getBoundingClientRect();
            const hit = document.elementFromPoint(box.x + box.width / 2, Math.min(box.y + box.height / 2, innerHeight - 1));
            return el.checkVisibility() && box.top >= 0 && box.top < innerHeight && hit !== null && el.contains(hit);
          }),
        );
      if (!(await quoteOnScreen())) {
        await page.locator("#themes li").filter({ hasText: top.name }).getByRole("button").click();
        clicks++;
        await expect.poll(quoteOnScreen).toBe(true);
      }
      runs.push({ answer, quote: seconds(), clicks });
    }
    const span = (key: "answer" | "quote") => `${Math.min(...runs.map((r) => r[key])).toFixed(2)} to ${Math.max(...runs.map((r) => r[key])).toFixed(2)}`;
    return `${runs[0].clicks} click${runs[0].clicks === 1 ? "" : "s"} to the first quote; seconds to the answer ${span("answer")}, to the first quote ${span("quote")}`;
  };
  await check("time to first value: live", "blocker", async () => `live: ${await firstValue(LIVE)}`);
  await check("time to first value: local build", "blocker", async () => `local: ${await firstValue(baseURL!)}`);
  checks.push({ project, id: "note: third-party console messages ignored", ok: true, level: "note", detail: ignored.size === 0 ? "none" : [...ignored].join(" | ") });

  writeFileSync(`${OUT}/results-${project}.json`, JSON.stringify(checks, null, 2));
  await context.close();
});
