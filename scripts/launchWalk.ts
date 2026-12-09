import { chromium, type BrowserContext, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";

// PQ-21: a recruiter's walk over the LIVE site, read only. Run by hand: `npx tsx scripts/launchWalk.ts`. Not part of `npm run verify`.
// It opens pages and files with GET and nothing else: every other request to the live site is stopped by the browser and counted, and it
// never types an access code and never presses a control that would call an AI. Screenshots and results go to private/live-check/ (git ignores it).

const LIVE = "https://pinquote.vercel.app";
const OUT = "private/live-check";
const SIZES = { desktop: { width: 1280, height: 800 }, phone: { width: 390, height: 844 } } as const;
type Size = keyof typeof SIZES;
mkdirSync(OUT, { recursive: true });

const results: Record<string, unknown> = {};
const note = (key: string, value: unknown) => {
  results[key] = value;
  console.log(`\n== ${key}\n${JSON.stringify(value, null, 1)}`);
};

async function open(size: Size, cold = true) {
  const browser = await chromium.launch();
  const context: BrowserContext = await browser.newContext({ viewport: SIZES[size], hasTouch: size === "phone", isMobile: size === "phone" });
  const stopped: string[] = [];
  await context.route(`${LIVE}/**`, (route) => {
    const request = route.request();
    if (request.method() === "GET" && !new URL(request.url()).pathname.startsWith("/api/")) return route.continue();
    stopped.push(`${request.method()} ${request.url()}`);
    return route.abort();
  });
  // tsx names every function it compiles; the page has no such helper.
  await context.addInitScript("window.__name = (f) => f;");
  const page = await context.newPage();
  void cold;
  return { browser, context, page, stopped };
}

/** Every console message of the site's own pages and every failed or 4xx/5xx request. */
function listen(page: Page) {
  const log: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error" || m.type() === "warning") log.push(`${m.type()}: ${m.text().slice(0, 240)} (${m.location().url.replace(LIVE, "")})`);
  });
  page.on("pageerror", (e) => log.push(`pageerror: ${e.message.slice(0, 240)}`));
  page.on("requestfailed", (r) => log.push(`requestfailed: ${r.url().replace(LIVE, "")} ${r.failure()?.errorText}`));
  page.on("response", (r) => r.status() >= 400 && log.push(`http ${r.status()}: ${r.url().replace(LIVE, "")}`));
  return log;
}

const inView = (page: Page, selector: string) =>
  page.evaluate((s) => {
    const el = document.querySelector(s);
    if (!el) return "missing";
    const box = el.getBoundingClientRect();
    return box.top >= 0 && box.bottom <= innerHeight + 1 && box.height > 0 ? "in view" : `out of view (top ${Math.round(box.top)}, bottom ${Math.round(box.bottom)}, viewport ${innerHeight})`;
  }, selector);

const settle = async (page: Page) => {
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(700);
};

// ---------------------------------------------------------------- 1. the first minute (cold, 1280 by 800, no stored data)
async function firstMinute() {
  const { browser, page, stopped } = await open("desktop");
  const log = listen(page);
  const start = Date.now();
  await page.goto(`${LIVE}/`, { waitUntil: "commit" });
  await page.getByRole("heading", { level: 1 }).waitFor();
  const headline = (Date.now() - start) / 1000;
  const paint = await page.evaluate(() => JSON.stringify(performance.getEntriesByType("paint").map((p) => [p.name, Math.round(p.startTime)])));
  const nav = await page.evaluate(() => {
    const n = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming;
    return { ttfb: Math.round(n.responseStart), domContentLoaded: Math.round(n.domContentLoadedEventEnd), load: Math.round(n.loadEventEnd), transferKB: Math.round(n.transferSize / 1024) };
  });
  await page.screenshot({ path: `${OUT}/first-minute-1-home.png` });
  const t1 = Date.now();
  await page.getByRole("link", { name: /try the demo/i }).click();
  await page.getByRole("heading", { level: 1 }).filter({ hasText: /came up|customers/i }).first().waitFor();
  const answer = (Date.now() - t1) / 1000;
  await page.locator("[data-theme-panel] blockquote").first().waitFor();
  const quote = (Date.now() - t1) / 1000;
  const inViewport = await page.evaluate(() => {
    const el = document.querySelector("[data-theme-panel] blockquote")!;
    const box = el.getBoundingClientRect();
    return box.top >= 0 && box.bottom <= innerHeight;
  });
  await page.screenshot({ path: `${OUT}/first-minute-2-demo.png` });
  note("first minute (cold, desktop)", {
    clicks_to_first_quote: 1,
    seconds_to_headline_from_navigation_start: headline,
    paint,
    nav,
    seconds_from_click_to_answer_heading: answer,
    seconds_from_click_to_first_quote: quote,
    first_quote_fully_in_first_screen: inViewport,
    console: log,
    stopped,
  });
  await browser.close();
}

// ---------------------------------------------------------------- 2 and 3. every page at both sizes: polish measures and the console
const PAGES = [
  "/",
  "/demo",
  "/demo?view=quotes",
  "/demo?view=brief",
  "/demo?theme=bank-feed-reliability-issues",
  "/demo?panel=findings",
  "/demo?panel=calls",
  "/demo?panel=loose",
  "/add",
  "/privacy",
  "/no-such-page",
];

async function pages(size: Size) {
  const { browser, page } = await open(size);
  const out: Record<string, unknown> = {};
  const log = listen(page);
  for (const path of PAGES) {
    log.length = 0;
    const response = await page.goto(`${LIVE}${path}`, { waitUntil: "networkidle" });
    await settle(page);
    const measures = await page.evaluate(() => {
      const visible = (el: Element) => (el as HTMLElement).checkVisibility?.() && getComputedStyle(el).visibility !== "hidden" && !el.closest("[inert]");
      const controls = [...document.querySelectorAll<HTMLElement>("a[href], button, input:not([type=hidden]), select, textarea, details > :first-child, [role=button]")].filter(visible);
      const small = controls
        .map((el) => {
          let box = el.getBoundingClientRect();
          // A button stretched over its row by a pseudo-element takes the presses of the whole row.
          const after = getComputedStyle(el, "::after");
          if (after.content !== "none" && after.position === "absolute" && el.offsetParent) box = el.offsetParent.getBoundingClientRect();
          return { label: (el.getAttribute("aria-label") || el.innerText || el.getAttribute("type") || el.tagName).trim().slice(0, 40), w: Math.round(box.width), h: Math.round(box.height), area: box.width * box.height };
        })
        .filter((c) => (c.w < 40 || c.h < 40) && c.w > 0);
      const fonts = new Set([...document.querySelectorAll("body *")].filter((el) => el.childNodes.length && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim())).map((el) => parseFloat(getComputedStyle(el).fontSize)));
      return {
        title: document.title,
        h1: [...document.querySelectorAll("h1")].map((h) => h.textContent!.trim().slice(0, 90)),
        scrollWidth: document.documentElement.scrollWidth,
        controls: controls.length,
        under40: small,
        smallestFontPx: Math.min(...fonts),
        imagesWithoutAlt: [...document.querySelectorAll("img:not([alt])")].length,
      };
    });
    // Keyboard: Tab through the first 12 stops and ask whether each shows a ring.
    const stops: string[] = [];
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press("Tab");
      stops.push(
        await page.evaluate(() => {
          const el = document.activeElement as HTMLElement | null;
          if (!el || el === document.body) return "body";
          const s = getComputedStyle(el);
          const ring = s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0 ? "ring" : s.boxShadow !== "none" ? "shadow" : "NO RING";
          return `${ring}: ${(el.getAttribute("aria-label") || el.innerText || el.tagName).trim().slice(0, 30)}`;
        }),
      );
    }
    await page.screenshot({ path: `${OUT}/${size}-${path.replace(/[^a-z0-9]+/gi, "_") || "home"}.png`, fullPage: false });
    out[path] = { status: response?.status(), ...measures, noRing: stops.filter((s) => s.startsWith("NO RING")), console: [...log] };
  }
  note(`pages at ${size}`, out);
  await browser.close();
}

// ---------------------------------------------------------------- 2. click paths on the demo (read only; no AI path is pressed)
async function clicks(size: Size) {
  const { browser, page, stopped } = await open(size);
  const log = listen(page);
  const found: string[] = [];
  const phone = size === "phone";
  const dialogs = () => page.evaluate(() => [...document.querySelectorAll("dialog[open]")].map((d) => d.getAttribute("aria-labelledby")));
  const step = async (name: string, run: () => Promise<string | void>) => {
    try {
      found.push(`${name}: ${(await run()) ?? "ok"}`);
    } catch (e) {
      found.push(`${name}: ERROR ${String(e).split("\n")[0].slice(0, 200)}`);
    }
  };
  const menu = async (label: string) => {
    if (phone) await page.getByRole("button", { name: /menu/i }).click();
    await page.getByRole("navigation").getByRole("link", { name: label, exact: true }).click();
  };

  await page.goto(`${LIVE}/demo`, { waitUntil: "networkidle" });
  await settle(page);

  await step("Back after choosing theme 2", async () => {
    const before = page.url();
    await page.locator("#themes li").nth(1).getByRole("button").click();
    await page.waitForTimeout(500);
    const afterClick = page.url();
    await page.goBack();
    await page.waitForTimeout(400);
    return `url ${before.replace(LIVE, "")} -> ${afterClick.replace(LIVE, "")} -> back ${page.url().replace(LIVE, "")}; scrollY ${await page.evaluate(() => scrollY)}`;
  });
  await step("number card: calls", async () => {
    await page.locator('[data-card="calls"]').getByRole("button").click();
    await page.waitForTimeout(400);
    const open = await dialogs();
    const v = await page.evaluate(() => {
      const d = document.querySelector("dialog[open]")!;
      const box = d.getBoundingClientRect();
      return box.top >= 0 && box.bottom <= innerHeight + 1;
    });
    await page.keyboard.press("Escape");
    await page.waitForTimeout(400);
    return `dialogs ${JSON.stringify(open)} in view ${v}; after Escape ${JSON.stringify(await dialogs())}, url ${page.url().replace(LIVE, "")}`;
  });
  await step("number card: top theme", async () => {
    await page.locator('[data-card="top"]').getByRole("button").click();
    await page.waitForTimeout(400);
    return `heading ${await inView(page, phone ? "#theme-said" : "#panel-said")}; focused ${await page.evaluate(() => document.activeElement?.id)}`;
  });
  await step("number card: quotes", async () => {
    await page.goto(`${LIVE}/demo`, { waitUntil: "networkidle" });
    await page.locator('[data-card="quotes"]').getByRole("button").click();
    await page.waitForTimeout(500);
    return `url ${page.url().replace(LIVE, "")}; h1 ${await inView(page, "main h1")}; scrollY ${await page.evaluate(() => scrollY)}`;
  });
  await step("number card: ungrouped", async () => {
    await page.goto(`${LIVE}/demo`, { waitUntil: "networkidle" });
    const card = page.locator('[data-card="ungrouped"]').getByRole("button");
    if ((await card.count()) === 0) return "no button (nothing ungrouped; card is plain)";
    await card.click();
    await page.waitForTimeout(400);
    return `dialogs ${JSON.stringify(await dialogs())}`;
  });
  await step("filter: plan chip then clear", async () => {
    await page.goto(`${LIVE}/demo`, { waitUntil: "networkidle" });
    const chips = page.getByRole("group", { name: /plan/i }).getByRole("button");
    const names = await chips.allInnerTexts();
    await chips.nth(1).click();
    await page.waitForTimeout(300);
    const counting = await page.getByRole("status").first().innerText();
    const heading = await page.locator("main h1").innerText();
    await page.getByRole("button", { name: /clear/i }).first().click();
    await page.waitForTimeout(300);
    return `chips ${JSON.stringify(names)}; after one: "${counting}" / "${heading.slice(0, 70)}"; counting "${await page.getByRole("status").first().innerText()}"; Counting line in view: ${await inView(page, '[role="status"]')}`;
  });
  await step("filter: country chip that empties the page", async () => {
    const chips = page.getByRole("group", { name: /countr/i }).getByRole("button");
    const n = await chips.count();
    const seen: string[] = [];
    for (let i = 1; i < n; i++) {
      await chips.nth(i).click();
      await page.waitForTimeout(150);
      seen.push(`${(await chips.nth(i).innerText()).trim()}: ${(await page.locator("main h1").innerText()).slice(0, 60)}`);
      await chips.nth(i).click();
    }
    return seen.join(" | ");
  });
  await step("filter: Canada alone", async () => {
    await page.getByRole("group", { name: /countr/i }).getByRole("button", { name: "Canada" }).click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${OUT}/${size}-canada.png` });
    const text = await page.locator("main").innerText();
    await page.getByRole("button", { name: /clear/i }).first().click();
    return text.replace(/\s+/g, " ").slice(0, 420);
  });
  await step("view: Quotes / Brief / Themes", async () => {
    const seen: string[] = [];
    for (const label of ["Quotes", "Brief", "Themes"]) {
      await menu(label);
      await page.waitForTimeout(450);
      seen.push(`${label}: url ${page.url().replace(LIVE, "")} h1 ${await inView(page, "main h1")} scrollY ${await page.evaluate(() => scrollY)}`);
    }
    return seen.join(" | ");
  });
  await step("Quotes view: open and close a theme row", async () => {
    await menu("Quotes");
    await page.waitForTimeout(400);
    const head = page.locator("details > :first-child").nth(1);
    await head.click();
    await page.waitForTimeout(250);
    return `rows ${await page.locator("details").count()}; opened ${await page.locator("details[open]").count()}`;
  });
  await step("Brief view: download", async () => {
    await menu("Brief");
    await page.waitForTimeout(400);
    const [download] = await Promise.all([page.waitForEvent("download", { timeout: 5000 }), page.getByRole("button", { name: /download/i }).click()]);
    return `saved as ${download.suggestedFilename()}`;
  });
  await step("show in call", async () => {
    await page.goto(`${LIVE}/demo`, { waitUntil: "networkidle" });
    await page.locator("#themes li").first().getByRole("button").click();
    await page.waitForTimeout(400);
    const scope = phone ? page.getByRole("dialog").filter({ has: page.locator("#theme-said") }) : page.locator("[data-theme-panel]");
    await scope.getByRole("button", { name: /show in the call/i }).first().click();
    await page.waitForTimeout(500);
    const marked = await page.evaluate(() => {
      const m = document.querySelector("dialog[open] mark");
      if (!m) return "no mark";
      const b = m.getBoundingClientRect();
      return b.top >= 0 && b.bottom <= innerHeight ? "mark in view" : "mark OUT of view";
    });
    await page.screenshot({ path: `${OUT}/${size}-call.png` });
    await page.keyboard.press("Escape");
    await page.waitForTimeout(300);
    return `${marked}; after Escape dialogs ${JSON.stringify(await dialogs())}; focus on ${await page.evaluate(() => (document.activeElement as HTMLElement)?.innerText?.slice(0, 30))}`;
  });
  await step("see all findings panel + Back", async () => {
    const scope2 = phone ? page.getByRole("dialog").filter({ has: page.locator("#theme-said") }) : page.locator("[data-theme-panel]");
    if (phone) {
      await page.goto(`${LIVE}/demo?theme=bank-feed-reliability-issues`, { waitUntil: "networkidle" });
    }
    await scope2.getByRole("button", { name: /see all/i }).first().click();
    await page.waitForTimeout(500);
    const url = page.url().replace(LIVE, "");
    await page.screenshot({ path: `${OUT}/${size}-findings.png` });
    await page.goBack();
    await page.waitForTimeout(400);
    return `opened at ${url}; Back -> ${page.url().replace(LIVE, "")}; dialogs ${JSON.stringify(await dialogs())}`;
  });
  await step("ask your customers: a prepared example", async () => {
    await page.goto(`${LIVE}/demo`, { waitUntil: "networkidle" });
    const chip = page.locator("#ask .ds-chip").first();
    await chip.scrollIntoViewIfNeeded();
    await chip.click();
    await page.waitForTimeout(400);
    return `answer shown: ${(await page.locator("[data-answer]").count()) > 0}; in view ${await inView(page, "[data-answer]")}`;
  });
  await step("this is wrong: mark, see mark, remove (local storage only)", async () => {
    await page.getByRole("button", { name: /this is wrong/i }).first().scrollIntoViewIfNeeded();
    await page.getByRole("button", { name: /this is wrong/i }).first().click();
    await page.waitForTimeout(300);
    const dialogOpen = JSON.stringify(await dialogs());
    await page.getByRole("radio").first().check();
    await page.getByRole("button", { name: /keep this mark/i }).click();
    await page.waitForTimeout(300);
    const kept = await page.locator("[data-kept]").innerText();
    return `dialog ${dialogOpen}; after save: "${kept}"; feedback card in view: ${await inView(page, "#feedback")}`;
  });
  await step("theme switch: light, dark, system", async () => {
    const seen: string[] = [];
    for (const label of ["Light", "Dark", "System"]) {
      await page.getByRole("group", { name: /theme|colour|color/i }).getByRole("button", { name: label }).click();
      seen.push(`${label}: data-theme=${await page.evaluate(() => document.documentElement.dataset.theme ?? "none")}`);
    }
    return seen.join(" | ");
  });
  await step("brand link and sidebar links", async () => {
    await menu("Privacy");
    await page.waitForTimeout(400);
    const where = page.url().replace(LIVE, "");
    await page.getByRole("link", { name: /pinquote/i }).first().click();
    await page.waitForTimeout(400);
    return `privacy -> ${where}; brand -> ${page.url().replace(LIVE, "")}`;
  });
  await step("add page: another call, remove it", async () => {
    await page.goto(`${LIVE}/add`, { waitUntil: "networkidle" });
    const submit = page.getByRole("button", { name: /find|send|run|read/i }).last();
    const disabled = await submit.isDisabled().catch(() => "n/a");
    const add = page.getByRole("button", { name: /add another/i });
    await add.click();
    const two = await page.locator("textarea").count();
    return `submit disabled while empty: ${disabled}; textareas after add: ${two}`;
  });
  await step("home: How it works anchor, GitHub link target", async () => {
    await page.goto(`${LIVE}/`, { waitUntil: "networkidle" });
    await page.getByRole("link", { name: /how it works/i }).click();
    await page.waitForTimeout(500);
    const how = await inView(page, "#how");
    const gh = await page.getByRole("link", { name: /github/i }).first().getAttribute("href");
    return `#how ${how}; GitHub href ${gh}`;
  });
  await step("looks clickable but is not (home): pointer cursor or underline without a link or button", async () => {
    const bad = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>("body *")]
        .filter((el) => el.checkVisibility() && getComputedStyle(el).cursor === "pointer" && !el.closest("a, button, details > :first-child, label, [role=button], [inert]"))
        .map((el) => el.tagName + "." + String(el.className).slice(0, 40))
        .slice(0, 8),
    );
    return bad.length ? `FOUND ${JSON.stringify(bad)}` : "none";
  });
  note(`click paths at ${size}`, { steps: found, console: log, stopped });
  await browser.close();
}

// ---------------------------------------------------------------- 4 and 5. links, and what a pasted link shows
async function links() {
  const { browser, page, context } = await open("desktop");
  const hrefs = new Map<string, string>();
  for (const path of ["/", "/demo", "/add", "/privacy", "/no-such-page"]) {
    await page.goto(`${LIVE}${path}`, { waitUntil: "networkidle" });
    for (const href of await page.$$eval("a[href]", (as) => as.map((a) => (a as HTMLAnchorElement).href))) hrefs.set(href, path);
  }
  const rows: string[] = [];
  for (const [href, from] of hrefs) {
    if (href.startsWith(`${LIVE}/demo?`) || href === `${LIVE}/demo?`) continue;
    try {
      const r = await context.request.get(href, { timeout: 20000 });
      rows.push(`${r.status()}  ${href}  (on ${from})`);
    } catch (e) {
      rows.push(`ERR  ${href}  ${String(e).split("\n")[0].slice(0, 80)}`);
    }
  }
  note("links found on the live site", rows);

  const files: string[] = [];
  for (const path of ["/favicon.ico", "/robots.txt", "/sitemap.xml", "/apple-touch-icon.png", "/opengraph-image", "/og.png"]) {
    const r = await context.request.get(`${LIVE}${path}`);
    files.push(`${r.status()}  ${path}  ${r.headers()["content-type"] ?? ""}`);
  }
  note("well-known files", files);

  const meta: Record<string, unknown> = {};
  for (const path of ["/", "/demo", "/add", "/privacy"]) {
    await page.goto(`${LIVE}${path}`, { waitUntil: "domcontentloaded" });
    meta[path] = await page.evaluate(() => ({
      title: document.title,
      lang: document.documentElement.lang,
      tags: [...document.querySelectorAll("head meta, head link[rel~=icon], head link[rel=canonical], head link[rel=manifest]")]
        .map((m) => m.outerHTML.slice(0, 200))
        .filter((h) => !/charset|next-size|preload|stylesheet/.test(h)),
    }));
  }
  note("meta tags per page", meta);

  // The README on GitHub: its links and pictures, read in the browser with GET only.
  await page.goto("https://github.com/kashyap1551/pinquote", { waitUntil: "domcontentloaded" });
  const readme = await page.$$eval("article.markdown-body a[href], article.markdown-body img[src]", (els) =>
    els.map((e) => ({ tag: e.tagName, url: (e as HTMLAnchorElement).href || (e as HTMLImageElement).src, alt: (e as HTMLImageElement).alt || "" })),
  );
  const seen = new Set<string>();
  const readmeRows: string[] = [];
  for (const { tag, url } of readme) {
    if (seen.has(url) || url.includes("#")) continue;
    seen.add(url);
    try {
      const r = await context.request.get(url, { timeout: 20000 });
      readmeRows.push(`${r.status()}  ${tag}  ${url}  ${r.headers()["content-length"] ?? ""}`);
    } catch (e) {
      readmeRows.push(`ERR  ${tag}  ${url}  ${String(e).split("\n")[0].slice(0, 80)}`);
    }
  }
  note("README links and pictures as GitHub shows them", readmeRows);
  await page.screenshot({ path: `${OUT}/github-readme.png` });
  await browser.close();
}

const which = process.argv[2];
const jobs: Record<string, () => Promise<void>> = {
  first: firstMinute,
  pagesDesktop: () => pages("desktop"),
  pagesPhone: () => pages("phone"),
  clicksDesktop: () => clicks("desktop"),
  clicksPhone: () => clicks("phone"),
  links,
};
async function main() {
  for (const [name, run] of Object.entries(jobs)) {
    if (which && which !== name) continue;
    await run();
    writeFileSync(`${OUT}/results-${name}.json`, JSON.stringify(results, null, 2));
  }
}
void main();
