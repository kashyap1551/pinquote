import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// The polish check's one rule that code can hold (docs/qa-kit/ui-polish-check.md): a transition names what it changes.

/** The CSS spellings, and the class names that make the same CSS. */
const EVERYTHING = /\b(?:transition|transition-property|will-change)\s*:\s*all(?![a-z-])|(?<![\w-])(?:transition|will-change)-all(?![\w-])|\[(?:transition|transition-property|will-change):all(?![a-z-])|(?:transition|transitionProperty|willChange):\s*["'`]all\b/;

describe("no transition of everything", () => {
  it("knows each way of writing it, and leaves the named ones alone", () => {
    for (const text of ["transition: all 0.2s", "transition:all", "transition-property: all;", "will-change: all", 'className="transition-all"', 'className="hover:will-change-all"', "[transition:all_.2s]", 'style={{ transition: "all 1s" }}'])
      expect(text).toMatch(EVERYTHING);
    for (const text of ["transition: transform 0.25s ease", "transition-transform", "transition-colors", "will-change: transform", "motion-reduce:transition-none", "overscroll-behavior: contain"])
      expect(text).not.toMatch(EVERYTHING);
  });

  it("is nowhere in the site", () => {
    const files = (readdirSync("src", { recursive: true }) as string[]).filter((file) => /\.(css|tsx?)$/.test(file));
    expect(files.length).toBeGreaterThan(30);
    const found = files.flatMap((file) =>
      readFileSync(join("src", file), "utf8")
        .split("\n")
        .flatMap((line, i) => (EVERYTHING.test(line) ? [`${file}:${i + 1}: ${line.trim()}`] : [])),
    );
    expect(found).toEqual([]);
  });
});
