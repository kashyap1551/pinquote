import { appendFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { liveCheck } from "../src/lib/day0/liveCheck";
import { dryAnswers } from "../tests/fixtures/dryRun";
import { fakeProvider } from "../tests/fixtures/live";

// npm run live-check -- --dry                        made-up answers; no call, and no settings file is read
// PINQUOTE_LIVE_GO=yes npm run live-check -- --publish   the real check, typed by the owner (docs/DEPLOY.md)

const folder = join("day0", "raw", "live-check", new Date().toISOString().replace(/[:.]/g, "-"));
const PUBLISHED = join("docs", "day0", "LIVE-CHECK-RESULTS.md");

liveCheck({
  args: process.argv.slice(2),
  env: process.env,
  loadSettings: () => {
    if (existsSync(".env.local")) process.loadEnvFile(".env.local");
  },
  fake: () => fakeProvider(dryAnswers()).provider,
  say: (line) => console.log(line),
  save: (file, text) => {
    mkdirSync(folder, { recursive: true });
    appendFileSync(join(folder, file), text);
  },
  folder,
  publish: (text) => writeFileSync(PUBLISHED, text),
}).then(
  (code) => process.exit(code),
  (error: unknown) => {
    // The message only: nothing here prints a setting or a request.
    console.error(error instanceof Error ? error.message : "The check failed.");
    process.exit(1);
  },
);
