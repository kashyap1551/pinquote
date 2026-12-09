import { describe, expect, it } from "vitest";
import { verdictOf, type Check } from "../scripts/smokeVerdict";

const check = (over: Partial<Check>): Check => ({ project: "desktop", id: "x", ok: true, level: "blocker", detail: "", ...over });

describe("the verdict of the live smoke test", () => {
  it("is SHIP when everything passed, and a failed note changes nothing", () => {
    expect(verdictOf([check({}), check({ level: "fix" }), check({ level: "note", ok: false })]).verdict).toBe("SHIP");
  });
  it("is SHIP WITH FIXES for a failed fix, and DO NOT SHIP for a failed blocker, which wins", () => {
    expect(verdictOf([check({}), check({ level: "fix", ok: false })]).verdict).toBe("SHIP WITH FIXES");
    expect(verdictOf([check({ level: "fix", ok: false }), check({ ok: false, detail: "status 500" })])).toEqual({
      verdict: "DO NOT SHIP",
      reasons: ["desktop: x: status 500"],
    });
  });
  it("is DO NOT SHIP when nothing ran", () => {
    expect(verdictOf([]).verdict).toBe("DO NOT SHIP");
  });
});
