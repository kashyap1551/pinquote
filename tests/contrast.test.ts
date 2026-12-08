import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// The colour pairs the pages use, read from the tokens in globals.css and held to WCAG AA: 4.5 to 1 for text, 3 to 1 for a control's border and the focus ring.

const css = readFileSync("src/app/globals.css", "utf8");

function tokens(selector: string): Record<string, string> {
  const at = css.search(new RegExp(`^\\s*${selector.replace(/[[\]()]/g, "\\$&")} \\{`, "m"));
  expect(at, `the block "${selector}"`).toBeGreaterThanOrEqual(0);
  const body = css.slice(css.indexOf("{", at) + 1, css.indexOf("}", at));
  return Object.fromEntries([...body.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
}

function ratio(a: string, b: string): number {
  const luminance = (hex: string) => {
    expect(hex).toMatch(/^#[0-9a-f]{6}$/);
    const [r, g, bl] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

const TEXT: [string, string[]][] = [
  ["ink", ["canvas", "surface-raised", "surface-sunken", "surface-hover", "accent-soft", "hero-top", "hero-middle"]],
  ["ink-secondary", ["canvas", "surface-raised", "surface-sunken", "surface-hover", "hero-top", "hero-middle"]],
  ["ink-tertiary", ["canvas", "surface-raised"]],
  ["accent", ["canvas", "surface-raised", "accent-soft", "hero-top"]],
  ["on-accent", ["accent"]],
  ["success", ["success-soft"]],
];

// A toggle may stand straight on the grey canvas or on a card. On the home page's tint #848b98 falls short, so the switch there has the tertiary ink for its border.
const CONTROLS: [string, string[]][] = [
  ["border-control", ["canvas", "surface-raised"]],
  ["ink-tertiary", ["hero-top"]],
  ["focus-ring", ["canvas", "surface-raised", "hero-top"]],
];

const light = tokens(":root");
const dark = tokens('[data-theme="dark"]');

describe.each([
  ["light", light],
  ["dark", dark],
])("%s", (_, theme) => {
  const pairs = (list: [string, string[]][]) => list.flatMap(([fg, grounds]) => grounds.map((bg) => [fg, bg] as const));
  it.each(pairs(TEXT))("text %s on %s is at least 4.5 to 1", (fg, bg) => {
    expect(ratio(theme[fg], theme[bg])).toBeGreaterThanOrEqual(4.5);
  });
  it.each(pairs(CONTROLS))("%s on %s is at least 3 to 1", (fg, bg) => {
    expect(ratio(theme[fg], theme[bg])).toBeGreaterThanOrEqual(3);
  });
});

describe("the tokens", () => {
  it("are the same for a visitor whose system is dark as for one who chose Dark", () => {
    expect(tokens(":root:not([data-theme])")).toEqual(dark);
  });

  it("carry Pinquote's accent, and the control border of the round file in light", () => {
    expect([light.accent, dark.accent]).toEqual(["#6d28d9", "#b49cfc"]);
    expect(light["border-control"]).toBe("#848b98");
  });
});
