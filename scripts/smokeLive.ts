import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { verdictOf, type Check } from "./smokeVerdict";

// npm run smoke:live (PQ-18): a read-only walk over https://pinquote.vercel.app in a headless browser, beside the local production build.
// It prints each check and one verdict: SHIP, SHIP WITH FIXES or DO NOT SHIP. It enters no access code and sends no call. Run it before
// every launch. It is not part of `npm run verify` or CI: it needs the network.

const OUT = "screenshots/pq-18";
const files = ["desktop", "phone"].map((project) => `${OUT}/results-${project}.json`);
mkdirSync(OUT, { recursive: true });
for (const file of files) rmSync(file, { force: true });

const env = { ...process.env, FORCE_COLOR: "0", GROQ_API_KEY: "", OPENROUTER_API_KEY: "", PINQUOTE_LIVE_GO: "", ACCESS_CODE: "", LIVE_MODE: "", LIVE_DAILY_CAP: "", AI_PROVIDER: "", ANTHROPIC_API_KEY: "", AI_DAILY_CALL_CAP: "" };
const run = spawnSync("npx", ["playwright", "test", "-c", "playwright.smoke.config.ts"], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, env });

const checks: Check[] = files.filter(existsSync).flatMap((file) => JSON.parse(readFileSync(file, "utf8")) as Check[]);
if (checks.length === 0) console.log(`${run.stdout ?? ""}${run.stderr ?? ""}`.split("\n").slice(-40).join("\n"));

const lines = checks.map((c) => `${c.ok ? "pass" : c.level === "note" ? "note" : "FAIL"}  ${c.project.padEnd(7)} ${c.id}${c.detail ? `  [${c.detail}]` : ""}`);
const { verdict, reasons } = verdictOf(checks);
const report = [
  ...lines,
  "",
  `checks: ${checks.filter((c) => c.level !== "note").length}, passed: ${checks.filter((c) => c.level !== "note" && c.ok).length}, failed: ${checks.filter((c) => c.level !== "note" && !c.ok).length}`,
  `VERDICT: ${verdict}`,
  ...reasons.map((r) => `  - ${r}`),
].join("\n");
writeFileSync(`${OUT}/verdict.txt`, `${report}\n`);
console.log(report);
process.exit(verdict === "SHIP" ? 0 : 1);
