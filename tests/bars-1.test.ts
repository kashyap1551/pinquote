import { describe, expect, it } from "vitest";
import { checkBars, drawn } from "./fixtures/bars";

describe("the themes' bars", () => {
  checkBars(1);

  // All calls: 13, 8, 8, 6.75, 6, 3, 3 (tests/demo.test.ts). The customers are 5, 4, 4, 3, 3, 3, 3, which would draw 100, 80, 80, 60...
  it("draws the saved data's scores", () => {
    expect(drawn({ plan: [], country: [] }).map((bar) => Math.round(bar.width))).toEqual([100, 62, 62, 52, 46, 23, 23]);
  });
});
