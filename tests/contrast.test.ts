import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// The colour pairs the pages use, read from the tokens in globals.css and held to WCAG AA: 4.5 to 1 for text, 3 to 1 for a control's border and the focus ring.
// Glass and gradients are measured at what can really lie behind the words: every layer painted over the ones under it.

const css = readFileSync("src/app/globals.css", "utf8");

/** The tokens of every block with this selector: ":root" has one for the colours and one for what light and dark share. */
function tokens(selector: string): Record<string, string> {
  const blocks = [...css.matchAll(new RegExp(`^\\s*${selector.replace(/[.[\]()]/g, "\\$&")} \\{([^}]*)\\}`, "gm"))];
  expect(blocks.length, `the block "${selector}"`).toBeGreaterThan(0);
  return Object.fromEntries(blocks.flatMap((block) => [...block[1].matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()])));
}

type Rgb = number[];

/** "#rrggbb" or "rgba(r, g, b, a)": its channels and how solid it is. */
function paint(value: string): { rgb: Rgb; alpha: number } {
  const hex = /^#([0-9a-f]{6})$/.exec(value);
  if (hex) return { rgb: [0, 2, 4].map((i) => parseInt(hex[1].slice(i, i + 2), 16)), alpha: 1 };
  const rgba = /^rgba\((\d+), (\d+), (\d+), ([\d.]+)\)$/.exec(value);
  expect(rgba, `a colour: ${value}`).not.toBeNull();
  return { rgb: rgba!.slice(1, 4).map(Number), alpha: Number(rgba![4]) };
}

/** What the eye gets: each layer painted over the ones before it. The first must be solid. */
function stack(...layers: string[]): Rgb {
  const [ground, ...rest] = layers.map(paint);
  expect(ground.alpha, `a solid ground under ${layers}`).toBe(1);
  return rest.reduce((under, { rgb, alpha }) => under.map((c, i) => rgb[i] * alpha + c * (1 - alpha)), ground.rgb);
}

function ratio(colour: string, ground: Rgb): number {
  const luminance = (channels: Rgb) => {
    const [r, g, b] = channels.map((c) => c / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [high, low] = [luminance(paint(colour).rgb), luminance(ground)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

const TEXT: [string, string[]][] = [
  ["ink", ["canvas", "surface-raised", "surface-sunken", "surface-hover", "accent-soft"]],
  ["ink-secondary", ["canvas", "surface-raised", "surface-sunken", "surface-hover"]],
  ["ink-tertiary", ["canvas", "surface-raised"]],
  ["accent", ["canvas", "surface-raised", "accent-soft"]],
  ["on-accent", ["accent"]],
  ["success", ["success-soft"]],
  // Live mode (PQ-09): typed words in a box, a refusal, and the button that is still off.
  ["ink", ["surface", "danger-soft"]],
  ["ink-secondary", ["surface-selected"]],
];

// A control may stand straight on the canvas or on a card.
const CONTROLS: [string, string[]][] = [
  ["border-control", ["canvas", "surface-raised", "surface"]],
  // The border of a box that is wrong, and the bar beside a refusal.
  ["danger", ["canvas", "surface-raised", "surface"]],
  ["focus-ring", ["canvas", "surface-raised"]],
];

const light = tokens(":root");
const dark = { ...light, ...tokens('[data-theme="dark"]') };

describe.each([
  ["light", light],
  ["dark", dark],
])("%s", (_, theme) => {
  const pairs = (list: [string, string[]][]) => list.flatMap(([fg, grounds]) => grounds.map((bg) => [fg, bg] as const));
  it.each(pairs(TEXT))("text %s on %s is at least 4.5 to 1", (fg, bg) => {
    expect(ratio(theme[fg], stack(theme[bg]))).toBeGreaterThanOrEqual(4.5);
  });
  it.each(pairs(CONTROLS))("%s on %s is at least 3 to 1", (fg, bg) => {
    expect(ratio(theme[fg], stack(theme[bg]))).toBeGreaterThanOrEqual(3);
  });

  // The app's ground: the canvas, bare or with a glow at its strongest.
  const grounds = [[theme.canvas], [theme.canvas, theme["glow-violet"]], [theme.canvas, theme["glow-pink"]]];

  it("the words that stand on the ground, over the darkest and the lightest of it", () => {
    for (const ground of grounds) for (const fg of ["ink", "ink-secondary"]) expect(ratio(theme[fg], stack(...ground)), `${fg} on ${ground}`).toBeGreaterThanOrEqual(4.5);
  });

  it("the frosted sidebar's words, its Menu button and the focus ring, over the darkest and the lightest ground behind it", () => {
    for (const ground of grounds) {
      const glass = stack(...ground, theme.glass);
      for (const fg of ["ink", "ink-secondary", "accent"]) expect(ratio(theme[fg], glass), `${fg} on ${glass}`).toBeGreaterThanOrEqual(4.5);
      for (const fg of ["border-control", "focus-ring"]) expect(ratio(theme[fg], glass), `${fg} on ${glass}`).toBeGreaterThanOrEqual(3);
    }
  });

  it("the quote cards' words: the customer's, the name under them and the kind", () => {
    for (const fg of ["ink", "ink-tertiary", "accent"]) expect(ratio(theme[fg], stack(theme["surface-raised"])), fg).toBeGreaterThanOrEqual(4.5);
  });

  it("white text on the gradient card, up to its lightest point: the light end, under the corner glow, a square of the checker or the chip", () => {
    const over = [[], ["gradient-glow"], ["gradient-dot"], ["gradient-glow", "gradient-dot"], ["gradient-chip"], ["gradient-glow", "gradient-chip"]];
    for (const end of ["gradient-deep", "gradient-mid", "gradient-light"]) {
      for (const layers of over) expect(ratio(theme["on-gradient"], stack(...[end, ...layers].map((name) => theme[name]))), [end, ...layers].join(" + ")).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("white text on both ends of the button", () => {
    for (const end of ["button-from", "button-to"]) expect(ratio(theme["on-gradient"], stack(theme[end])), end).toBeGreaterThanOrEqual(4.5);
  });
});

describe("the home page", () => {
  const glows = [[], ["site-violet"], ["site-pink"], ["site-indigo"], ["site-violet", "site-pink"]];

  it("holds its words and the focus ring over each glow", () => {
    for (const layers of glows) {
      const ground = stack(dark.canvas, ...layers.map((name) => dark[name]));
      for (const fg of ["ink", "ink-secondary"]) expect(ratio(dark[fg], ground), `${fg} over ${layers}`).toBeGreaterThanOrEqual(4.5);
      expect(ratio(dark["focus-ring"], ground), `${layers}`).toBeGreaterThanOrEqual(3);
    }
  });

  it("holds the quote card's words on its glass, whatever lies behind it, up to white", () => {
    for (const behind of [dark.canvas, "#ffffff"]) {
      for (const fg of ["ink", "ink-secondary", "accent"]) expect(ratio(dark[fg], stack(behind, dark["glass-float"])), `${fg} over ${behind}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("paints the page behind it in its own plum", () => {
    expect(dark.canvas).toBe("#0d0912");
    expect(css).toContain(`body:has(.site) {\n    background: ${dark.canvas};`);
  });
});

describe("the tokens", () => {
  it("are the same for a visitor whose system is dark as for one who chose Dark", () => {
    expect(tokens(":root:not([data-theme])")).toEqual(tokens('[data-theme="dark"]'));
  });

  it("carry Pinquote's accent, and the control border of the round file in light", () => {
    expect([light.accent, dark.accent]).toEqual(["#6d28d9", "#b49cfc"]);
    expect(light["border-control"]).toBe("#848b98");
  });
});
