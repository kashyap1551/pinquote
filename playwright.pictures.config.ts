import { defineConfig } from "@playwright/test";
import base from "./playwright.config";

// `npm run pictures`: retakes the README's pictures (docs/pictures/) from the production build, on invented data, with the browser tests'
// own server, canary settings and two screen sizes. It is apart from `npm run e2e` so that no test run rewrites a picture.

export default defineConfig({ ...base, testMatch: "**/*.shot.ts", reporter: "list", retries: 0 });
