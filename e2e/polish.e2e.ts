import { expect, test, type Page } from "@playwright/test";
import { DEMO } from "../src/app/wording";
import { accessible } from "./helpers";

// Two small faults the live walk of PQ-33 saw (PQ-37): on a phone a theme with a long name pushed its yearly value to the left of a line of
// its own; and a Revenue or Spec view opened by its address drew the focus ring round its heading, for a visitor who had pressed nothing.
// Screenshots go to screenshots/pq-37/ (not kept in git).

const VIEWS = [
  { view: "revenue", name: DEMO.nav.revenue },
  { view: "spec", name: DEMO.nav.spec },
] as const;

/** Each theme's yearly value is either beside the first line of its name or alone on a line under it, and in both at the right-hand edge. */
async function valuesSitRight(page: Page, where: string) {
  const rows = await page.locator("[data-stake]").evaluateAll((items) =>
    items.map((item) => {
      const name = item.querySelector("h3")!;
      const value = item.querySelector("[data-total]")!;
      const line = parseFloat(getComputedStyle(name).lineHeight);
      const [n, v, edge] = [name, value, name.parentElement!].map((el) => el.getBoundingClientRect());
      return { theme: name.textContent!, line, nameTop: n.top, nameBottom: n.bottom, nameRight: n.right, valueTop: v.top, valueLeft: v.left, valueRight: v.right, valueHeight: v.height, edge: edge.right, left: edge.left };
    }),
  );
  expect(rows.length).toBeGreaterThan(3);
  for (const r of rows) {
    const label = `${where}: ${r.theme}`;
    expect(Math.abs(r.valueRight - r.edge), `${label}: the value is at the right-hand edge`).toBeLessThanOrEqual(1);
    expect(r.valueHeight, `${label}: the value stays on one line`).toBeLessThan(r.line * 1.6);
    const beside = r.valueTop < r.nameTop + r.line / 2;
    const under = r.valueTop >= r.nameBottom - 1;
    expect(beside || under, `${label}: the value is beside the first line of the name or clear under it`).toBe(true);
    if (beside) expect(r.valueLeft, `${label}: the value does not run into the name`).toBeGreaterThanOrEqual(r.nameRight - 1);
    expect(r.valueLeft, `${label}: the value is inside the card`).toBeGreaterThanOrEqual(r.left);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth), `${where}: the page scrolls sideways`).toBeLessThanOrEqual(page.viewportSize()!.width);
}

for (const theme of ["light", "dark"] as const) {
  test(`${theme}: Revenue keeps each yearly value at the right of its theme, at this width and at 320 px`, async ({ page }, info) => {
    await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
    await page.goto("/demo?view=revenue", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { level: 1, name: DEMO.nav.revenue })).toBeVisible();
    await valuesSitRight(page, `${page.viewportSize()!.width} px`);
    await accessible(page);
    await page.screenshot({ path: `screenshots/pq-37/revenue-${info.project.name}-${theme}.png`, animations: "disabled" });
    await page.setViewportSize({ width: 320, height: 700 });
    await valuesSitRight(page, "320 px");
  });

  for (const { view, name } of VIEWS) {
    test(`${theme}: ${name} opened by its address has no focus ring until a key is used`, async ({ page }, info) => {
      await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
      await page.goto(`/demo?view=${view}`, { waitUntil: "networkidle" });
      const heading = page.getByRole("heading", { level: 1, name });
      await expect(heading).toBeVisible();
      const drawn = () => heading.evaluate((el) => ({ focused: el === document.activeElement, ring: el.matches(":focus-visible"), outline: getComputedStyle(el).outlineStyle, width: parseFloat(getComputedStyle(el).outlineWidth) }));
      // Nothing has been pressed: no focus, so no outline.
      expect(await drawn()).toMatchObject({ focused: false, ring: false });
      await accessible(page);
      await page.screenshot({ path: `screenshots/pq-37/${view}-address-${info.project.name}-${theme}.png`, animations: "disabled" });

      // The menu's links; a phone folds them away until its button is pressed.
      const link = (label: string) => page.getByRole("navigation", { name: DEMO.nav.label }).getByRole("link", { name: label, exact: true });
      const reach = async (label: string) => {
        if (!(await link(label).isVisible())) await page.getByRole("button", { name: DEMO.nav.menu }).click();
        return link(label);
      };

      // A mouse press moves the focus to the new view's heading, and draws no ring.
      await (await reach(DEMO.nav.brief)).click();
      const brief = page.getByRole("heading", { level: 1, name: DEMO.nav.brief });
      await expect(brief).toBeFocused();
      expect(await brief.evaluate((el) => el.matches(":focus-visible"))).toBe(false);

      // A key press moves it there too, and the ring is drawn.
      const back = await reach(name);
      await back.focus();
      await page.keyboard.press("Enter");
      await expect(heading).toBeFocused();
      expect(await drawn()).toMatchObject({ focused: true, ring: true });
      expect((await drawn()).width).toBeGreaterThanOrEqual(2);
      expect((await drawn()).outline).not.toBe("none");
    });
  }
}
