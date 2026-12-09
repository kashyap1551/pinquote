import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Only `main` deploys on Vercel (PQ-20): the owner's plan allows 100 deployments a day for all his projects, and every branch push had made one.
// Pull requests still get GitHub's checks. Vercel reads this file; no test calls the network.

const config = JSON.parse(readFileSync("vercel.json", "utf8")) as { git?: { deploymentEnabled?: Record<string, boolean> } };

describe("vercel.json", () => {
  it("turns every branch off and `main` on", () => {
    expect(config.git?.deploymentEnabled?.["**"]).toBe(false);
    expect(config.git?.deploymentEnabled?.main).toBe(true);
  });
});
