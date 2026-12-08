import { appendFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createGroqClient } from "../src/lib/ai/groq";
import { Ledger, tokensOf } from "../src/lib/ai/ledger";
import { costUsd, LIMITS, MODEL } from "../src/lib/ai/models";
import { PROMPT_HASH } from "../src/lib/ai/prompts";
import { requireSetting } from "../src/lib/config";
import { readFixtures, readSetB } from "../src/lib/day0/key";
import { plan, prepare, replay, runDay0, TOKEN_CAP, type Saved, type Store } from "../src/lib/day0/pipeline";
import { incompleteReport, scoredReport } from "../src/lib/day0/report";
import { scoreSets } from "../src/lib/day0/score";

// npm run day0 -- --dry          what would be sent; no call, and no settings file is read
// npm run day0 -- --rescore      the saved answers scored again; no call, and no settings file is read
// PINQUOTE_LIVE_GO=yes npm run day0   the live run, typed by the owner

const RAW = join("day0", "raw", PROMPT_HASH);
const RESULTS = join("docs", "day0", "DAY0-RESULTS.md");

/** Written beside the file and moved over it, so that a run cut short leaves no half a file. */
function writeJson(path: string, value: unknown): void {
  writeFileSync(`${path}.tmp`, JSON.stringify(value, null, 2));
  renameSync(`${path}.tmp`, path);
}

const readJson = <T>(path: string): T | null => (existsSync(path) ? (JSON.parse(readFileSync(path, "utf8")) as T) : null);

/** Written by the same code as the live run's file, from what that run saved. The time in its head stays the run's. */
async function rescore(): Promise<number> {
  const when = /^Run: (.+? UTC)\./m.exec(readFileSync(RESULTS, "utf8"))?.[1];
  const usage = readJson<ConstructorParameters<typeof Ledger>[0]>(join(RAW, "ledger.json"));
  if (!when || !usage) throw new Error(`There is no finished run of prompt ${PROMPT_HASH} to score again. Nothing was written.`);
  const { key, calls } = readFixtures();
  const setB = readSetB();
  const outcome = await replay(prepare(calls), prepare(setB.calls), (step) => readJson<Saved>(join(RAW, `${step}.json`)));
  if (!outcome.complete) throw new Error("The saved run is not complete. Nothing was written.");
  const customers = calls.map((c) => ({ id: c.id, name: c.customer, tags: c.tags }));
  // shortcut: the note names PQ-05d's change; reword it when the answers are next scored again.
  const note = `Scored again from the saved answers of ${when}, after PQ-05d's pronoun gate.`;
  writeFileSync(RESULTS, scoredReport(scoreSets(key, outcome, customers, setB.key), new Ledger(usage).lines(), when, setB.key.themes, note));
  console.log(`Scored again with no call: ${RESULTS}`);
  return 0;
}

async function main(): Promise<number> {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === "--rescore") return rescore();
  if (args.some((a) => a !== "--dry")) {
    console.error(`Unknown argument. Use: npm run day0 -- --dry, npm run day0 -- --rescore, or PINQUOTE_LIVE_GO=yes npm run day0`);
    return 1;
  }
  const dry = args.includes("--dry");
  // Read from the shell before any settings file, so that a file cannot switch the live run on.
  const go = process.env.PINQUOTE_LIVE_GO === "yes";

  const { key, calls } = readFixtures();
  const prepared = prepare(calls);
  const setB = readSetB();
  const apart = prepare(setB.calls);
  const planned = plan([...prepared, ...apart]);
  console.log(`Day 0 ${dry ? "(dry run: nothing is sent)" : go ? "(live)" : "(no live go)"}`);
  console.log(`model ${MODEL}, prompt hash ${PROMPT_HASH}`);
  const extractions = prepared.length + apart.length;
  console.log(`${extractions} calls read, all passed the input gate and redaction`);
  console.log(`plan: ${extractions} extraction calls (${prepared.length}, and ${apart.length} of set B) and 1 grouping call (of the ${prepared.length} only)`);
  for (const c of planned.calls) {
    console.log(`  ${c.step}: ${c.lines ? `${c.lines} lines, ` : ""}about ${c.inputTokens} input tokens, at most ${c.maxOutputTokens} output tokens`);
  }
  console.log(`estimate: about ${planned.inputTokens} input tokens; at most ${planned.maxTokens} tokens in all (cap ${TOKEN_CAP})`);
  console.log(`time: up to about ${planned.calls.length} minutes, as ${LIMITS.tokensPerMinute} tokens a minute allows about one call a minute; cost estimate $${costUsd(planned.inputTokens, planned.maxTokens - planned.inputTokens).toFixed(2)} on Groq's free plan`);
  if (dry) return 0;

  if (!go) {
    console.error("Nothing was sent. A live run needs PINQUOTE_LIVE_GO=yes, typed by the owner.");
    return 1;
  }
  if (existsSync(".env.local")) process.loadEnvFile(".env.local");
  const apiKey = requireSetting("GROQ_API_KEY");

  mkdirSync(RAW, { recursive: true });
  const ledgerPath = join(RAW, "ledger.json");
  const ledger = new Ledger(readJson(ledgerPath) ?? {});
  const store: Store = {
    load: (step) => readJson<Saved>(join(RAW, `${step}.json`)),
    save: (step, saved) => writeJson(join(RAW, `${step}.json`), saved),
  };
  const client = createGroqClient({
    apiKey,
    ledger,
    tokenCap: TOKEN_CAP,
    onUsage: () => writeJson(ledgerPath, ledger),
    onAnswer: (answer) => appendFileSync(join(RAW, "answers.jsonl"), `${JSON.stringify(answer)}\n`),
    onLog: (line) => {
      console.log(line);
      appendFileSync(join(RAW, "calls.log"), `${line}\n`);
    },
    onWait: (message) => console.log(message),
  });

  const started = Date.now();
  const outcome = await runDay0({ prepared, apart, chat: client.chat, store, say: (m) => console.log(m) });
  const when = new Date().toISOString().slice(0, 16).replace("T", " ") + " UTC";
  const customers = calls.map((c) => ({ id: c.id, name: c.customer, tags: c.tags }));
  mkdirSync(join("docs", "day0"), { recursive: true });
  writeFileSync(RESULTS, outcome.complete ? scoredReport(scoreSets(key, outcome, customers, setB.key), ledger.lines(), when, setB.key.themes) : incompleteReport(outcome, ledger.lines(), when));

  const total = ledger.total();
  console.log(ledger.lines().join("\n"));
  console.log(`time ${((Date.now() - started) / 1000).toFixed(0)} seconds; tokens ${tokensOf(total)} of ${TOKEN_CAP}; cost estimate $${costUsd(total.promptTokens, total.completionTokens).toFixed(4)}`);
  console.log(`${outcome.complete ? "Scored" : "Incomplete, not scored"}: ${RESULTS}`);
  return outcome.complete ? 0 : 1;
}

main().then(
  (code) => process.exit(code),
  (error: unknown) => {
    // The message only: nothing here prints a setting or a request.
    console.error(error instanceof Error ? error.message : "The run failed.");
    process.exit(1);
  },
);
