import { execFileSync } from "node:child_process";
import { createHash, randomInt } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SPEC } from "../src/app/wording";
import data from "../src/demo/data.json";
import { loadDemo } from "../src/demo/load";
import { specMarkdown } from "../src/demo/specText";
import { viewDemo } from "../src/demo/view";
import { anthropicClient } from "../src/lib/ai/anthropic";
import type { GroqClient } from "../src/lib/ai/groq";
import { CLAUDE_LIMITS, MODEL, OPENROUTER_CEILING_PER_MILLION_USD } from "../src/lib/ai/models";
import { createOpenRouterClient } from "../src/lib/ai/openrouter";
import { findingSchema } from "../src/lib/ai/schemas";
import { requireSetting } from "../src/lib/config";
import { anthropicBatch } from "../src/lib/day0/batch";
import { readFixtures } from "../src/lib/day0/key";
import { prepare } from "../src/lib/day0/pipeline";
import { blindOrder, CHALLENGERS, currentTokens, firstBatch, plannedUsd, rematchReport, REMATCH_CAP_USD, runChallengers, runCurrent, worstCaseUsd, type Batch, type Inputs } from "../src/lib/day0/rematch";
import { nightRecordings } from "../src/lib/day0/nightRecordings";
import { audioEval, RECORDINGS_DIR } from "../src/lib/day0/audioEval";
import { HARD_DIR } from "../src/lib/day0/hardSet";
import { NIGHT_DIR } from "../src/lib/day0/night";
import { companiesEval, COMPANIES_RAW, COMPANIES_RESULTS } from "../src/lib/day0/companiesEval";
import { rotaplumEval } from "../src/lib/day0/rotaplumEval";
import { hardAudioEval } from "../src/lib/day0/hardEval";
import { specZdrCheck } from "../src/lib/day0/specZdrCheck";
import { typeSecret } from "../src/lib/day0/secret";
import { siteCheck } from "../src/lib/day0/siteCheck";
import { smoke } from "../src/lib/day0/smoke";
import { verifyFindings } from "../src/lib/evidence/verify";
import { readWav } from "../src/lib/audio/wav";
import { SECTIONS } from "../src/lib/spec/gate";
import { audioStandIn } from "../tests/fixtures/audioStandIn";
import { siteStandIn } from "../tests/fixtures/siteStandIn";
import { standIn } from "../tests/fixtures/smokeStandIn";

// PQ-68: the business report on four invented companies it has never seen, three times each (src/lib/day0/companiesEval.ts).
// npm run eval -- --companies --dry                 what would be sent and what it could cost; nothing is sent
// PINQUOTE_NIGHT_USD=1 npm run eval -- --companies  the paid run, typed by the owner: at most that many dollars, all tries together
//
// PQ-59: the business report on the invented company Rotaplum, scored against its planted problems (src/lib/day0/rotaplumEval.ts).
// npm run eval -- --rotaplum --round-1 --dry        shows the plan; nothing is sent
// npm run eval -- --rotaplum --round-1 [--model=x]  20 conversations. Paid: only with PINQUOTE_NIGHT_USD set by the owner, the most the night may cost
// npm run eval -- --rotaplum --all                  all 60, three times, totals only
//
// PQ-37: the live site, walked once by the owner: the sample recording uploaded and a spec drafted, with his access code typed at the prompt.
// npm run eval -- --site --dry                      made-up answers; nothing is sent and no code is asked for
// PINQUOTE_LIVE_GO=yes npm run eval -- --site       the live run, typed by the owner: at most 4 requests and $0.20
//
// PQ-29, Phase B: the two transcription candidates on the three recordings (src/lib/day0/audioEval.ts). Make them first: npm run recordings
// npm run eval -- --audio --dry                     made-up answers; no call, and no settings file is read
// PINQUOTE_LIVE_GO=yes npm run eval -- --audio      the live run, typed by the owner: at most $0.30
// PQ-42: the same on the 12 hard recordings (docs/rounds/PQ-42.md). Make them first: npm run recordings -- --hard
// npm run eval -- --audio-hard --dry                made-up answers; shows the plan, the cost and the limits
// PINQUOTE_LIVE_GO=yes npm run eval -- --audio-hard the live run, typed by the owner: at most $0.30
// PQ-43: the spec step with zero data retention (the setting SPEC_ZDR), one draft through OpenRouter: at most $0.05
// npm run eval -- --spec-zdr --dry                  made-up answers; shows the plan and the limits
// PINQUOTE_LIVE_GO=yes npm run eval -- --spec-zdr   the live run, typed by the owner
//
// PQ-28, Phase B: one smoke test of the live path with the table of models.ts, on invented calls (src/lib/day0/smoke.ts).
// npm run eval -- --smoke --dry                     made-up answers; no call, and no settings file is read
// PINQUOTE_LIVE_GO=yes npm run eval -- --smoke      the live run, typed by the owner: at most 5 requests and $0.10
//
// PQ-27, Phase B: the rematch, on the invented calls only.
// npm run eval -- --dry              what would be sent and the most it could cost; no call, and no settings file is read
// PINQUOTE_LIVE_GO=yes npm run eval  the live run, typed by the owner. Stops before it could pass $2. Safe to run again: nothing is paid twice.

const RAW = join("day0", "raw", "pq-27");
const RESULTS = join("docs", "day0", "PQ-27-REMATCH.md");
const AUDIO_RESULTS = join("docs", "day0", "PQ-29-AUDIO.md");
const HARD_RESULTS = join("docs", "day0", "PQ-42-AUDIO-HARD.md");
const PRIVATE = join("private", "pq-27");

/** Written beside the file and moved over it, so that a run cut short leaves no half a file. */
function writeJson(path: string, value: unknown): void {
  writeFileSync(`${path}.tmp`, JSON.stringify(value, null, 2));
  renameSync(`${path}.tmp`, path);
}

const readJson = <T>(path: string): T | null => (existsSync(path) ? (JSON.parse(readFileSync(path, "utf8")) as T) : null);

const demo = loadDemo();
const [top] = viewDemo(demo).problems;

function inputs(): Inputs {
  const { key, calls } = readFixtures();
  return {
    key,
    customers: calls.map((c) => ({ id: c.id, name: c.customer, tags: c.tags })),
    calls: prepare(calls),
    fixed: Object.fromEntries(data.calls.map((c) => [c.id, c.findings.map((f) => findingSchema.parse(f))])),
    theme: { name: top.name, quotes: top.items.map((f) => ({ id: f.id, kind: f.kind, severity: f.severity, text: f.quote })) },
  };
}

/** The current model's answers are kept as they come, so that a second run does not ask for them again. */
const kept =
  (chat: GroqClient["chat"]): GroqClient["chat"] =>
  async (request) => {
    const path = join(RAW, `current-${createHash("sha256").update(`${request.step}\0${request.system}\0${request.user}`).digest("hex").slice(0, 16)}.json`);
    const saved = readJson<Awaited<ReturnType<typeof chat<never>>>>(path);
    if (saved) return saved;
    const answer = await chat(request);
    writeJson(path, answer);
    return answer;
  };

async function main(): Promise<number> {
  const args = process.argv.slice(2);
  if (args.includes("--companies")) {
    if (args.some((a) => a !== "--companies" && a !== "--dry")) {
      console.error("Use: npm run eval -- --companies [--dry]");
      return 1;
    }
    const loadSettings = () => {
      if (existsSync(".env.local")) process.loadEnvFile(".env.local");
    };
    return companiesEval({ dry: args.includes("--dry"), env: process.env, loadSettings, say: (line) => console.log(line), publish: (markdown) => writeFileSync(COMPANIES_RESULTS, markdown), keep: (name, value) => writeJson(join(COMPANIES_RAW, `${name}.json`), value) });
  }
  if (args.includes("--rotaplum")) {
    const loadSettings = () => {
      if (existsSync(".env.local")) process.loadEnvFile(".env.local");
    };
    if (args.includes("--recordings")) return nightRecordings({ dry: args.includes("--dry"), env: process.env, loadSettings, say: (line) => console.log(line) });
    // The amount is taken from the shell here, before any settings file is read, so that a file cannot set it.
    return rotaplumEval({ args, env: process.env, loadSettings, say: (line) => console.log(line), keep: (name, value) => writeJson(join(NIGHT_DIR, `run-${name}.json`), value) });
  }
  const modes: string[] = args.filter((a) => a === "--smoke" || a === "--audio" || a === "--audio-hard" || a === "--spec-zdr" || a === "--site");
  if (args.some((a) => a !== "--dry" && !modes.includes(a)) || modes.length > 1) {
    console.error("Unknown argument. Use: npm run eval -- [--smoke | --audio | --audio-hard | --spec-zdr | --site] [--dry], with PINQUOTE_LIVE_GO=yes for a live run");
    return 1;
  }
  const dry = args.includes("--dry");
  const loadSettings = () => {
    if (existsSync(".env.local")) process.loadEnvFile(".env.local");
  };
  if (args.includes("--spec-zdr")) {
    return specZdrCheck({ dry, env: process.env, loadSettings, say: (line) => console.log(line), send: dry ? standIn : fetch });
  }
  if (args.includes("--audio-hard")) {
    const read = (id: string) => {
      const path = join(HARD_DIR, `${id}.wav`);
      return existsSync(path) ? readFileSync(path) : null;
    };
    return hardAudioEval({ dry, env: process.env, loadSettings, say: (line) => console.log(line), send: dry ? audioStandIn : fetch, read, keep: (markdown) => writeFileSync(HARD_RESULTS, markdown) });
  }
  if (args.includes("--audio")) {
    const read = (id: string) => {
      const path = join(RECORDINGS_DIR, `${id}.wav`);
      return existsSync(path) ? readFileSync(path) : null;
    };
    return audioEval({ dry, env: process.env, loadSettings, say: (line) => console.log(line), send: dry ? audioStandIn : fetch, read, keep: (markdown) => writeFileSync(AUDIO_RESULTS, markdown) });
  }
  if (args.includes("--site")) {
    // The sample as the browser would hand it over: decoded to 16 kHz mono 16-bit sound by the Mac's own converter, in a folder that is removed after.
    const recording = () => {
      const folder = mkdtempSync(join(tmpdir(), "pinquote-site-"));
      try {
        const out = join(folder, "sample.wav");
        execFileSync("afconvert", ["-f", "WAVE", "-d", "LEI16@16000", "-c", "1", "public/sample-recording.m4a", out], { stdio: "ignore" });
        // afconvert marks its 16-bit file "extensible" (0xFFFE); the sound is the same plain PCM, so the tag is set to 1 for readWav.
        // shortcut: assumes the "fmt " chunk comes first, as afconvert writes it; upgrade if the converter or the file ever changes.
        const bytes = readFileSync(out);
        new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).setUint16(20, 1, true);
        return readWav(bytes);
      } catch {
        return null;
      } finally {
        rmSync(folder, { recursive: true, force: true });
      }
    };
    return siteCheck({ dry, env: process.env, say: (line) => console.log(line), send: dry ? siteStandIn : fetch, ask: () => typeSecret("Access code (nothing shows as you type): "), recording });
  }
  if (args.includes("--smoke")) {
    return smoke({ dry, env: process.env, loadSettings, say: (line) => console.log(line), send: dry ? standIn : fetch });
  }
  // Read from the shell before any settings file, so that a file cannot switch the live run on.
  const go = process.env.PINQUOTE_LIVE_GO === "yes";

  const given = inputs();
  const first = await firstBatch(given);
  console.log(`PQ-27 rematch ${dry ? "(dry run: nothing is sent)" : go ? "(live)" : "(no live go)"}`);
  console.log(`${given.calls.length} invented calls, all passed the input gate and redaction; spec theme: ${given.theme.name}`);
  for (const model of CHALLENGERS) {
    const own = first.filter((r) => r.params.model === model);
    console.log(`  ${model}: ${own.length} requests in the first batch and 1 grouping in the second; at most $${worstCaseUsd(own).toFixed(3)} for the first`);
  }
  console.log(`  effort: extraction ${CLAUDE_LIMITS.extract.effort}, grouping ${CLAUDE_LIMITS.group.effort}, spec ${CLAUDE_LIMITS.spec.effort}`);
  const tokens = currentTokens(given);
  const current = (tokens.input * OPENROUTER_CEILING_PER_MILLION_USD.prompt + tokens.output * OPENROUTER_CEILING_PER_MILLION_USD.completion) / 1_000_000;
  console.log(`  ${MODEL} through OpenRouter: ${given.calls.length + 3} requests; at most about $${current.toFixed(3)} at a ceiling price set high on purpose`);
  const most = plannedUsd(first) + current;
  console.log(`most it could cost: Claude $${plannedUsd(first).toFixed(2)} (batches, half price) + current model $${current.toFixed(2)} = $${most.toFixed(2)}, cap $${REMATCH_CAP_USD}`);
  if (dry) return 0;

  if (!go) {
    console.error("Nothing was sent. A live run needs PINQUOTE_LIVE_GO=yes, typed by the owner.");
    return 1;
  }
  if (most >= REMATCH_CAP_USD) {
    console.error(`Nothing was sent: the run could pass $${REMATCH_CAP_USD}.`);
    return 1;
  }
  if (existsSync(".env.local")) process.loadEnvFile(".env.local");
  // Both are asked for before anything is sent.
  const anthropicKey = requireSetting("ANTHROPIC_API_KEY");
  const openRouterKey = requireSetting("OPENROUTER_API_KEY");
  mkdirSync(RAW, { recursive: true });

  const started = Date.now();
  const used = { input: 0, output: 0 };
  const openRouter = createOpenRouterClient({ apiKey: openRouterKey, onLog: (line) => console.log(line) });
  const counted: GroqClient["chat"] = async (request) => {
    const answer = await kept(openRouter.chat)(request);
    used.input += answer.log.promptTokens;
    used.output += answer.log.completionTokens;
    return answer;
  };
  const baseline = await runCurrent(given, counted);
  if (!baseline.own && !baseline.grouping) {
    console.error(`The current model could not be run, so nothing was sent to Claude:\n${baseline.failed.join("\n")}`);
    return 1;
  }
  const baselineUsd = baseline.cost.extract + baseline.cost.group + baseline.cost.spec;

  const sentPath = join(RAW, "batches.json");
  const sent = {
    load: (name: string) => readJson<Record<string, string>>(sentPath)?.[name] ?? null,
    save: (name: string, id: string) => writeJson(sentPath, { ...readJson<Record<string, string>>(sentPath), [name]: id }),
  };
  const send = anthropicBatch(anthropicClient(anthropicKey), sent, (m) => console.log(m));
  const batch: Batch = async (requests) => {
    const results = await send(requests);
    for (const result of results.values()) {
      if (!("reply" in result)) continue;
      const { usage } = result.reply;
      used.input += usage.input_tokens + (usage.cache_creation_input_tokens ?? 0) + (usage.cache_read_input_tokens ?? 0);
      used.output += usage.output_tokens;
    }
    return results;
  };
  const claude = await runChallengers(given, batch, (m) => console.log(m), baselineUsd);
  const contenders = [baseline, ...claude.contenders];

  // The drafts, in a random order, and apart from them who wrote which.
  mkdirSync(PRIVATE, { recursive: true });
  const order = blindOrder(contenders, (n) => randomInt(n));
  const quotes = { shown: 0, notFound: 0 };
  const drafts = order.map(({ letter, contender }) => {
    const { spec } = contender;
    if (!spec) return `# Draft ${letter}\n\nThis draft could not be made.\n`;
    for (const id of SECTIONS.flatMap((section) => spec.sections[section].flatMap((claim) => claim.ids))) {
      const finding = top.items.find((f) => f.id === id)!;
      quotes.shown++;
      quotes.notFound += verifyFindings([finding], demo.calls[finding.customerId]).dropped.length;
    }
    return `# Draft ${letter}\n\n${specMarkdown(demo, top, spec, SPEC.byAi)}`;
  });
  const intro = "Three drafts of one theme, each by a different model, in a random order. For each, decide: useful, or not useful. Send your three answers before you open which-model.json.";
  writeFileSync(join(PRIVATE, "specs-to-rate.md"), `${[intro, ...drafts].join("\n\n---\n\n")}\n`);
  writeJson(join(PRIVATE, "which-model.json"), Object.fromEntries(order.map(({ letter, contender }) => [letter, contender.model])));

  const when = new Date().toISOString().slice(0, 16).replace("T", " ") + " UTC";
  writeFileSync(RESULTS, rematchReport(contenders, when, quotes));
  console.log(`tokens ${used.input} in, ${used.output} out; time ${((Date.now() - started) / 1000).toFixed(0)} seconds`);
  console.log(`cost: Claude $${claude.spentUsd.toFixed(4)} + current model $${baselineUsd.toFixed(4)} = $${(claude.spentUsd + baselineUsd).toFixed(4)}`);
  console.log(`results: ${RESULTS}`);
  console.log(`to rate: ${join(PRIVATE, "specs-to-rate.md")}`);
  return 0;
}

main().then(
  (code) => process.exit(code),
  (error: unknown) => {
    // The message only: nothing here prints a setting or a request.
    console.error(error instanceof Error ? error.message : "The run failed.");
    process.exit(1);
  },
);
