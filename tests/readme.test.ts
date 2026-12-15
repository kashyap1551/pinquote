import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";

// The README is the first page of the repository (PQ-17, PQ-19): it stays short, every link and picture inside the repository exists, and
// its three pictures (SHOWCASE-1, and the framed mockup at the top) are under 1 MB and say what they show. Links to other sites are not followed: no test calls the network.

const README = "README.md";
const MAX_PICTURE_BYTES = 1024 * 1024;

/** Every `[text](target)` and `![alt](target)` of a text, with the line it is on. */
export function links(markdown: string) {
  const found: { line: number; image: boolean; text: string; target: string }[] = [];
  markdown.split("\n").forEach((line, i) => {
    for (const match of line.matchAll(/(!?)\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) found.push({ line: i + 1, image: match[1] === "!", text: match[2], target: match[3] });
  });
  return found;
}

/** A link that stays inside the repository: not another site, not a mail address, not a place on this page. */
const inside = (target: string) => !/^([a-z][a-z0-9+.-]*:|#)/i.test(target);
const fileOf = (target: string) => join(dirname(README), decodeURIComponent(target.split("#")[0].split("?")[0]));

const text = readFileSync(README, "utf8");
const all = links(text);

describe("the README's links and pictures", () => {
  it("finds the links it should, and tells the ones inside from the ones outside", () => {
    expect(links('see [a](docs/a.md#x) and ![alt text](p/b.jpg "title") and [out](https://example.com/x)')).toEqual([
      { line: 1, image: false, text: "a", target: "docs/a.md#x" },
      { line: 1, image: true, text: "alt text", target: "p/b.jpg" },
      { line: 1, image: false, text: "out", target: "https://example.com/x" },
    ]);
    expect(["docs/a.md", "docs/", "../x"].every(inside)).toBe(true);
    expect(["https://example.com", "mailto:a@b.c", "#top"].some(inside)).toBe(false);
    expect(all.length).toBeGreaterThan(10);
  });

  it("each relative link and picture points at something that exists", () => {
    const missing = all.filter((link) => inside(link.target) && !existsSync(fileOf(link.target))).map((link) => `line ${link.line}: ${link.target}`);
    expect(missing).toEqual([]);
  });

  it("each picture has alt text, and is under 1 MB", () => {
    const pictures = all.filter((link) => link.image);
    expect(pictures.length, "the style asks for three pictures").toBe(3);
    for (const picture of pictures) {
      expect(picture.text.trim().length, `line ${picture.line}: a picture with no alt text`).toBeGreaterThan(10);
      expect(inside(picture.target), `line ${picture.line}: a picture from another site`).toBe(true);
      expect(statSync(fileOf(picture.target)).size, `line ${picture.line}: ${picture.target} is over 1 MB`).toBeLessThanOrEqual(MAX_PICTURE_BYTES);
    }
  });

  it("is short, and links the live site and the demo at their real addresses", () => {
    expect(text.trimEnd().split("\n").length).toBeLessThanOrEqual(120);
    const targets = all.map((link) => link.target);
    expect(targets).toContain("https://pinquote.vercel.app");
    expect(targets).toContain("https://pinquote.vercel.app/demo");
  });

  it("the files that the long sections moved to have links that hold", () => {
    // What the README no longer holds lives in these, and their own links inside the repository must hold too.
    for (const doc of ["docs/EVALUATION.md", "docs/HOW-IT-WORKS.md", "docs/LIMITS.md"]) {
      const missing = links(readFileSync(doc, "utf8"))
        .filter((link) => inside(link.target) && !existsSync(join(dirname(doc), decodeURIComponent(link.target.split("#")[0].split("?")[0]))))
        .map((link) => `${doc} line ${link.line}: ${link.target}`);
      expect(missing).toEqual([]);
    }
  });
});
