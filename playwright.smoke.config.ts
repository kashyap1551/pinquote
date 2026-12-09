import { defineConfig } from "@playwright/test";
import base from "./playwright.config";

// `npm run smoke:live`: one read-only run of a headless browser over the live site, beside the local production build (the browser tests'
// own server, so that the words can be compared). Apart from `npm run verify`, `npm run e2e` and CI: it needs the network. Specs are *.smoke.ts.

export default defineConfig({
  ...base,
  testMatch: "**/*.smoke.ts",
  reporter: "list",
  retries: 0,
  timeout: 900_000,
  expect: { timeout: 15_000 },
});
