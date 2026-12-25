import { defineConfig } from "@playwright/test";
import { CANARIES } from "./e2e/canaries";

// The pages in a real browser. The PRODUCTION build is served on port 3400 (3000 is for `npm run dev`; PINQUOTE_E2E_PORT names another, for a
// computer where something else already holds 3400, as other projects' browser tests do: PQ-46), with no real key in the server and
// live mode off: nothing here can call an AI. Specs are e2e/*.e2e.ts: vitest only looks in tests/.

const PORT = Number(process.env.PINQUOTE_E2E_PORT ?? 3400);

export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/*.e2e.ts",
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  forbidOnly: Boolean(process.env.CI),
  reporter: [["list"], ["html", { outputFolder: "playwright-report", open: "never" }]],
  outputDir: `test-results/${PORT}`,
  use: { baseURL: `http://127.0.0.1:${PORT}`, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { browserName: "chromium", viewport: { width: 1280, height: 800 } } },
    { name: "phone", use: { browserName: "chromium", viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } },
  ],
  webServer: {
    // PINQUOTE_E2E_BUILT=yes: `npm run build` has just been run, so that several parts (--shard=1/4, each on a port of its own) can share it.
    command: `${process.env.PINQUOTE_E2E_BUILT === "yes" ? "" : "npm run build && "}npm run start -- -p ${PORT}`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: false,
    timeout: 300_000,
    // Every one is set, so that a local settings file cannot hand a real key to the test server.
    env: { ...CANARIES, LIVE_MODE: "", LIVE_DAILY_CAP: "", AI_PROVIDER: "", AI_DAILY_CALL_CAP: "", SPEC_ZDR: "", OPEN_TRY: "", OPEN_TRY_DAILY_USD: "", PINQUOTE_LIVE_GO: "", NEXT_TELEMETRY_DISABLED: "1" },
  },
});
