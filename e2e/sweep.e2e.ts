import { expect, test, type Page } from "@playwright/test";
import { watch } from "./helpers";
import { arrive, seed, STATES, stubRoutes } from "./states";

// The dead-click sweep (PQ-16). Every control a visitor can reach is clicked from a fresh page, and the click must show something where the
// visitor is looking: a new address, a dialog or panel, the focus on a new heading or region, or other words on the screen. A change below the
// fold does not count. Every control is also at least 40 by 40 px. No AI call: the routes are answered here by the product's own handlers
// with a made-up service.

type Control = { path: string; label: string; skip: string; width: number; height: number };

/** Every control a pointer can reach now, in page order, each with a selector that finds it again on a fresh page. */
function controls(page: Page): Promise<Control[]> {
  return page.evaluate(() => {
    const SELECTOR = 'a[href], button, summary, [role="button"], [role="tab"]';
    const found: Control[] = [];
    for (const el of document.querySelectorAll<HTMLElement>("body *")) {
      const control = el.matches(SELECTOR);
      // Anything else that shows a pointer says it can be pressed. A form field's own label is not such a thing.
      const looks = !control && getComputedStyle(el).cursor === "pointer" && !el.closest(`${SELECTOR}, label, input, select, textarea`) && getComputedStyle(el.parentElement!).cursor !== "pointer";
      if (!control && !looks) continue;
      if (el.matches(":disabled, [aria-disabled=true]") || !el.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
      el.scrollIntoView({ block: "center", inline: "nearest" });
      const box = el.getBoundingClientRect();
      const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
      // Not reachable: off screen, inert, behind a dialog, or covered by something else.
      if (!hit || !el.contains(hit)) continue;
      // A button stretched over its row or card takes the presses of the whole of it.
      const after = getComputedStyle(el, "::after");
      const area = after.content !== "none" && after.position === "absolute" && el.offsetParent && getComputedStyle(el).position === "static" ? el.offsetParent.getBoundingClientRect() : box;
      const link = el.closest("a");
      const skip =
        el.closest<HTMLElement>("[data-qa-skip]")?.dataset.qaSkip ??
        (link && new URL(link.href, location.href).origin !== location.origin ? "a link to another site" : link?.hasAttribute("download") ? "a download" : "");
      const steps: string[] = [];
      for (let node: Element = el; node !== document.body; node = node.parentElement!) steps.unshift(`${node.tagName.toLowerCase()}:nth-child(${[...node.parentElement!.children].indexOf(node) + 1})`);
      const named = (el.getAttribute("aria-labelledby") ?? "").split(" ").map((id) => document.getElementById(id)?.textContent ?? "").join(" ");
      const label = (el.getAttribute("aria-label") || named.trim() || el.textContent || el.tagName).trim().replace(/\s+/g, " ").slice(0, 80);
      found.push({ path: `body > ${steps.join(" > ")}`, label: looks ? `looks clickable: ${label}` : label, skip, width: Math.round(area.width), height: Math.round(area.height) });
    }
    window.scrollTo(0, 0);
    return found;
  });
}

/** What the visitor sees now. */
function screen(page: Page) {
  return page.evaluate(() => {
    const inView = (r: DOMRect) => r.width > 1 && r.height > 1 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth;
    const over = [...document.querySelectorAll("dialog:modal")];
    let text = "";
    let all = "";
    for (const root of over.length ? over : [document.body]) {
      const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      while (walk.nextNode()) {
        const node = walk.currentNode;
        const words = node.textContent!.trim();
        const parent = node.parentElement!;
        if (!words || parent.closest("script, style") || !parent.checkVisibility({ visibilityProperty: true })) continue;
        all += `${words}|`;
        const range = document.createRange();
        range.selectNodeContents(node);
        if ([...range.getClientRects()].some(inView)) text += `${words}|`;
      }
      // The word a closed dropdown shows is its chosen one, which is no text of the page's: "Swap the two speakers" changes only these.
      for (const select of root.querySelectorAll("select")) {
        if (!select.checkVisibility({ visibilityProperty: true })) continue;
        const chosen = `${select.selectedOptions[0]?.text ?? ""}|`;
        all += chosen;
        if (inView(select.getBoundingClientRect())) text += chosen;
      }
    }
    const panels = [...document.querySelectorAll("dialog, [role=dialog], [role=region], section[aria-label], section[aria-labelledby]")]
      .filter((el) => el.checkVisibility({ visibilityProperty: true }) && inView(el.getBoundingClientRect()))
      .map((el) => el.getAttribute("aria-label") ?? el.getAttribute("aria-labelledby") ?? el.tagName);
    const active = document.activeElement;
    const heading = active?.matches("h1, h2, h3, h4, [role=region], [role=dialog], dialog, section, summary ~ *") && inView(active.getBoundingClientRect()) ? `${active.tagName} ${active.textContent!.slice(0, 60)}` : "";
    return { url: location.href, text, all, panels, heading };
  });
}

type Screen = Awaited<ReturnType<typeof screen>>;

const shows = (before: Screen, now: Screen) =>
  now.url !== before.url || now.panels.some((panel) => !before.panels.includes(panel)) || (now.heading !== "" && now.heading !== before.heading) || now.text !== before.text;

for (const state of STATES) {
  test(`every control shows something: ${state.name}`, async ({ page, baseURL }, info) => {
    test.setTimeout(240_000);
    await page.emulateMedia({ reducedMotion: "reduce" });
    const seen = watch(page, baseURL!);
    await seen.start();
    await stubRoutes(page);
    await seed(page, state);
    let other = "";
    page.on("download", () => (other = "a download"));
    page.on("dialog", (dialog) => {
      other = "the browser's own question";
      void dialog.dismiss();
    });
    page.on("popup", (popup) => {
      other = "a new tab";
      void popup.close();
    });

    await arrive(page, state);
    const all = await controls(page);
    expect(all.length, "no control found: the page did not draw").toBeGreaterThan(0);

    // A keyboard's focus is drawn on every control, skipped or not.
    await page.keyboard.press("Tab");
    const bare = await page.evaluate(
      (paths) =>
        paths.filter((path) => {
          const el = document.querySelector<HTMLElement>(path)!;
          el.focus({ preventScroll: true });
          const style = getComputedStyle(el);
          return !el.matches(":focus-visible") || style.outlineStyle === "none" || parseFloat(style.outlineWidth) === 0;
        }),
      all.map((c) => c.path),
    );

    const small = all.filter((c) => c.width < 40 || c.height < 40).map((c) => `${c.label}: ${c.width}x${c.height}`);
    const dead: string[] = [];
    // Clicks that passed only by a way beyond the four: a download, a new tab, the browser's own question or message.
    const beyond: string[] = [];
    let clicked = 0;
    for (const control of all) {
      if (control.skip) continue;
      await arrive(page, state);
      const target = page.locator(control.path);
      await target.evaluate((el) => el.scrollIntoView({ block: "center", inline: "nearest" }));
      const before = await screen(page);
      other = "";
      clicked++;
      await target.click({ timeout: 5000 });
      let now = before;
      const until = Date.now() + 2000;
      while (!other && !shows(before, now) && Date.now() < until) {
        // A form with something missing: the browser says what, in a bubble of its own, and puts the focus on the field.
        if (await page.evaluate(() => document.activeElement?.matches("input:invalid, textarea:invalid, select:invalid") ?? false).catch(() => false)) other = "the browser's own message";
        now = await screen(page).catch(() => now);
      }
      if (other && !shows(before, now)) beyond.push(`${control.label}: ${other}`);
      if (!other && !shows(before, now)) dead.push(`"${control.label}": ${now.all !== before.all ? "changed only out of view" : "nothing changed"}`);
    }

    const size = page.viewportSize()!;
    const where = `${state.name} at ${size.width}x${size.height}`;
    const skipped = all.filter((c) => c.skip);
    console.log(`SWEEP ${JSON.stringify({ project: info.project.name, state: state.name, found: all.length, clicked, skipped: skipped.map((c) => `${c.label}: ${c.skip}`), beyond, dead, small })}`);
    expect.soft(dead.map((d) => `${where}: ${d}`), "dead clicks").toEqual([]);
    expect.soft(small.map((s) => `${where}: ${s}`), "smaller than 40 by 40 px").toEqual([]);
    expect.soft(bare.map((path) => `${where}: ${all.find((c) => c.path === path)!.label}`), "no ring when the keyboard reaches it").toEqual([]);
    expect(seen.outside, "requests to other hosts").toEqual([]);
    expect(seen.problems.filter((problem) => !/40[134]/.test(problem)), "console errors and page errors").toEqual([]);
  });
}
