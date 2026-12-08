import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Every live run rewrites the Day 0 results file. Nothing of the demo may read it, or the next run could turn its tests red with no code change.

const listed = (dir: string, name: RegExp = /./) => readdirSync(dir).filter((f) => name.test(f)).map((f) => join(dir, f));

const demoFiles = [...listed("tests", /^demo.*\.ts$/), ...listed("e2e", /^demo.*\.ts$/), ...listed("src/demo"), ...listed("src/app/demo")];

describe("the demo and the live run's results", () => {
  it("are not tied: no file of the demo names the results file or its folder", () => {
    expect(demoFiles).toEqual(expect.arrayContaining([join("tests", "demo.test.ts"), join("e2e", "demo.e2e.ts"), join("src/demo", "load.ts")]));
    expect(demoFiles.filter((file) => /DAY0-RESULTS|docs\W+day0/i.test(readFileSync(file, "utf8")))).toEqual([]);
  });
});
