import { z } from "zod";
import { logLine, type CallLog } from "../ai/groq";
import { MODEL, OPENROUTER_CEILING_PER_MILLION_USD as CEILING } from "../ai/models";
import { createOpenRouterClient } from "../ai/openrouter";
import type { Clock } from "../ai/pacer";
import { PROMPT_HASH } from "../ai/prompts";
import { handleAsk } from "../ask/handler";
import { ASK_PROMPT_HASH, MAX_ASK_TOKENS } from "../ask/prompt";
import { requireSetting } from "../config";
import { CODE_HEADER } from "../live/limits";
import { liveSummary, type Provider } from "../live/pipeline";
import { readFixtures, readSetB } from "./key";
import { plan, prepare, runDay0, type IdFinding, type Incomplete } from "./pipeline";
import { bars, cell, flat, items, percent } from "./report";
import { scoreSets, type Scores, type Sets } from "./score";

// Live mode's first real check (PQ-12): the invented calls through the OpenRouter provider live mode uses, with its prompts and gates, then
// one question through "Ask". Day 0's bars and gates are read on the answers. Nothing is sent unless the owner says so, every request is
// refused here first unless it asks for zero data retention, and an estimate above the cap stops the run before it starts.

/** One of the demo's example questions: the invented calls answer it. */
export const QUESTION = "What goes wrong with the bank feed?";
export const DEFAULT_MAX_USD = 0.5;
/** Day 0's worst case for its 17 calls is under 95,000 tokens; the question adds a few thousand. Nothing is sent that could pass this. */
export const TOKEN_CAP = 115_000;
/** The question's input is the checked quotes, which are not known before the run. */
const ASK_INPUT_GUESS = 2_500;

const USAGE = "Use: npm run live-check -- [--dry] [--publish] [--max-usd=0.50]";

/** The most a run could cost at the ceiling price: the input it plans, and every other token up to the cap as output. */
export function costCeiling(inputTokens: number, tokenCap = TOKEN_CAP): number {
  return (inputTokens * CEILING.prompt + (tokenCap - inputTokens) * CEILING.completion) / 1_000_000;
}

/** The provider options the client really puts in a request, read before any call: this fetch answers here and sends nothing. */
export async function providerSent(create = createOpenRouterClient): Promise<unknown> {
  let sent: unknown;
  const here: typeof fetch = async (_, init) => {
    sent = (JSON.parse(String(init?.body)) as { provider?: unknown }).provider;
    return Response.json({ choices: [{ message: { content: "{}" }, finish_reason: "stop" }] });
  };
  await create({ apiKey: "no-key", fetcher: here }).chat({ step: "preflight", promptHash: "", system: "", user: "", schema: z.object({}), maxCompletionTokens: 1 });
  return sent;
}

export const keepsNothing = (provider: unknown): boolean => z.object({ zdr: z.literal(true), data_collection: z.literal("deny") }).safeParse(provider).success;

type Asked = { ok: true; sentences: { text: string; ids: string[] }[]; dropped: number } | { ok: false; error: string };

/** The question through live mode's own door, handler and gate. The door's code is made up here: no server and no visitor is involved. */
async function ask(provider: Provider, findings: readonly IdFinding[], say: (line: string) => void): Promise<Asked> {
  const code = "opened-inside-this-process";
  const response = await handleAsk(
    new Request("http://localhost/api/ask", { method: "POST", headers: { [CODE_HEADER]: code }, body: JSON.stringify({ question: QUESTION, quotes: findings.map((f) => ({ id: f.id, text: f.quote })) }) }),
    { env: { LIVE_MODE: "on", ACCESS_CODE: code, OPENROUTER_API_KEY: "held-by-the-provider" }, provider: () => provider, counter: { day: "", runs: 0 }, log: say },
  );
  const body = (await response.json()) as { sentences: { text: string; ids: string[] }[]; dropped: number; error: string };
  return response.ok ? { ok: true, sentences: body.sentences, dropped: body.dropped } : { ok: false, error: body.error };
}

const GATES = 4;

/** The bars of one set, quality first: recall, precision, lines, grouping. Then the zero-tolerance gates, the pronoun gate among them. */
function barsOf(s: Scores, allowOne: boolean) {
  const he = s.gendered.length;
  return [...bars(s, allowOne), { name: "Summaries with he/she/him/her/his/hers", result: String(he), bar: "0", pass: he === 0 }];
}

/** Day 0's bars on all 12 calls and on the 4 held-out calls (there within one item), and the same on set B, which is never grouped. */
export function judge(sets: Sets) {
  const all = barsOf(sets.all, false);
  const heldOut = barsOf(sets.heldOut, true);
  const setB = barsOf(sets.setB, true);
  const grouping = 3;
  const pass = [...all, ...heldOut, ...setB.filter((_, i) => i !== grouping)].every((b) => b.pass);
  const rows = all.map((b, i) => `| ${b.name} | ${b.bar} | ${cell(b)} | ${cell(heldOut[i])} | ${i === grouping ? "not grouped" : cell(setB[i])} |`);
  const head = (first: string) => [`| ${first} | Bar | All ${sets.all.perCall.length} calls | ${sets.heldOut.perCall.length} held-out calls | Set B, ${sets.setB.perCall.length} calls |`, "|---|---|---|---|---|"];
  return {
    pass,
    text: [
      "## Day 0 bars",
      "",
      ...head("Measure"),
      ...rows.slice(0, GATES),
      "",
      "On the held-out calls and on set B a quality bar may pass within one item.",
      "",
      "## Zero-tolerance gates",
      "",
      ...head("Gate"),
      ...rows.slice(GATES),
      "",
      "Every count shown is made by code and the AI is asked for none. The tests hold that; this run does not measure it.",
    ],
  };
}

const money = (usd: number) => (Number.isNaN(usd) ? "unknown" : `$${usd.toFixed(4)}`);

/** Tokens, time and cost for each step, and the total. A step OpenRouter gave no cost for is said to be unknown, and left out of the sum. */
export function usageTable(logs: readonly CallLog[], seconds: number): string[] {
  const sum = (pick: (log: CallLog) => number) => logs.reduce((total, log) => total + pick(log), 0);
  const unknown = logs.filter((log) => Number.isNaN(log.costUsd)).length;
  return [
    "## Tokens, time and cost",
    "",
    "| Step | Requests | Prompt tokens | Completion tokens | Seconds | Cost | Outcome |",
    "|---|---|---|---|---|---|---|",
    ...logs.map((log) => `| ${log.step} | ${log.requests} | ${log.promptTokens} | ${log.completionTokens} | ${log.seconds.toFixed(1)} | ${money(log.costUsd)} | ${log.outcome} |`),
    `| total | ${sum((l) => l.requests)} | ${sum((l) => l.promptTokens)} | ${sum((l) => l.completionTokens)} | ${seconds.toFixed(1)} | ${money(sum((l) => (Number.isNaN(l.costUsd) ? 0 : l.costUsd)))}${unknown > 0 ? `, and ${unknown} unknown` : ""} | |`,
  ];
}

function askSection(asked: Asked, findings: readonly IdFinding[]): string[] {
  const quoteOf = new Map(findings.map((f) => [f.id, f.quote]));
  const result = asked.ok
    ? `**Ask: ${asked.sentences.length > 0 ? "PASS" : "FAIL"}.** Sentences that stand on their quotes: ${asked.sentences.length}. Left out by the gate: ${asked.dropped}.`
    : `**Ask: FAIL.** The question was not answered (${asked.error}).`;
  return [
    "## Ask your customers",
    "",
    `Question: ${QUESTION}`,
    "",
    result,
    "",
    ...(asked.ok ? asked.sentences.flatMap((s) => [`- ${flat(s.text)}`, ...s.ids.map((id) => `  - ${id}: "${flat(quoteOf.get(id)!)}"`)]) : []),
    "",
    "Read each sentence against its quotes: code cannot tell whether a quote bears its sentence out.",
  ];
}

function reported({ all, heldOut, setB }: Sets): string[] {
  const each = (pick: (s: Scores) => Scores["recall"]) => `all calls ${percent(pick(all))}, held-out ${percent(pick(heldOut))}, set B ${percent(pick(setB))}`;
  return [
    "## Reported, no bar",
    "",
    `- Kind as in the key: ${each((s) => s.kindRight)}`,
    `- Severity as in the key: ${each((s) => s.severityRight)}`,
    `- Dropped by the code check, never shown: ${each((s) => s.dropped)}`,
    `- The top three themes are the key's: ${all.topThree.match ? "yes" : "no"}`,
    "",
    "## Planted findings missed",
    "",
    ...(all.missed.length + setB.missed.length === 0 ? ["None."] : [...all.missed, ...setB.missed].map((m) => `- ${m.call} ${m.theme} at ${m.lines.join(", ")}`)),
    "",
    "## Findings not in the key, for the reviewer to judge",
    "",
    ...items([...all.unmatched, ...setB.unmatched]),
    "",
    "## Interviewer or trap lines taken, and the injection",
    "",
    ...items([...all.badTakes, ...setB.badTakes, ...all.injection]),
    ...all.injectionThemes.map((name) => `- Theme name: ${flat(name)}`),
  ];
}

const unfinished = (outcome: Incomplete): string[] => [
  "## Not finished, so not scored",
  "",
  ...outcome.failed.map((f) => `- Failed: ${f.step}. ${flat(f.message)}`),
  `- Not tried: ${outcome.notTried.join(", ") || "none"}`,
];

export type LiveCheck = {
  args: readonly string[];
  env: Record<string, string | undefined>;
  /** Reads the owner's settings file into `env`. Called only for a real run that has the go. */
  loadSettings: () => void;
  /** The dry run's made-up service. */
  fake: () => Provider;
  say: (line: string) => void;
  /** Adds to a file of this run's own folder, which git ignores. */
  save: (file: string, text: string) => void;
  folder: string;
  /** Writes docs/day0/LIVE-CHECK-RESULTS.md. */
  publish: (text: string) => void;
  /** For the tests: the client, its fetch and its clock. */
  client?: typeof createOpenRouterClient;
  fetcher?: typeof fetch;
  clock?: Clock;
};

export async function liveCheck(deps: LiveCheck): Promise<number> {
  const { args, env, say, save } = deps;
  const dry = args.includes("--dry");
  const publish = args.includes("--publish");
  const capArgument = args.find((a) => a.startsWith("--max-usd="));
  const maxUsd = capArgument ? Number(capArgument.slice("--max-usd=".length) || NaN) : DEFAULT_MAX_USD;
  if (args.some((a) => a !== "--dry" && a !== "--publish" && a !== capArgument) || !(maxUsd >= 0)) {
    say(`Unknown argument or cap. Nothing was sent. ${USAGE}`);
    return 1;
  }
  if (dry && publish) {
    say("A dry run's answers are made up, so they are not published. Nothing was done.");
    return 1;
  }
  // Read before any settings file, so that a file cannot switch the live run on.
  const go = env.PINQUOTE_LIVE_GO === "yes";

  const { key, calls } = readFixtures();
  const setB = readSetB();
  const prepared = prepare(calls);
  const apart = prepare(setB.calls);
  const inputTokens = plan([...prepared, ...apart]).inputTokens + ASK_INPUT_GUESS;
  const ceiling = costCeiling(inputTokens);
  say(`Live check ${dry ? "(dry run: made-up answers, nothing is sent)" : "(real)"}`);
  say(`model ${MODEL} through OpenRouter, prompt hashes ${PROMPT_HASH} (extraction) and ${ASK_PROMPT_HASH} (ask)`);
  say(`plan: ${prepared.length + apart.length} extraction calls (${prepared.length}, and ${apart.length} of set B), 1 grouping call and 1 question, of at most ${MAX_ASK_TOKENS} answer tokens`);
  say(`estimate: about ${inputTokens} input tokens, at most ${TOKEN_CAP} tokens in all, at most $${ceiling.toFixed(2)} (cap $${maxUsd.toFixed(2)}); a few minutes`);

  if (!keepsNothing(await providerSent(deps.client))) {
    say('Stopped before any call: a request would not ask for zero data retention (zdr: true) and no data collection (data_collection: "deny").');
    return 1;
  }
  say('Every request asks for zero data retention (zdr: true) and no data collection (data_collection: "deny").');
  if (ceiling > maxUsd) {
    say(`Stopped before any call: the estimated cost, at most $${ceiling.toFixed(2)}, is above the cap of $${maxUsd.toFixed(2)}.`);
    return 1;
  }
  if (!dry && env.CI) {
    say("Nothing was sent: the live check never runs in CI.");
    return 1;
  }
  if (!dry && !go) {
    say("Nothing was sent. A real run needs PINQUOTE_LIVE_GO=yes, typed by the owner. To try the command with no key: npm run live-check -- --dry");
    return 1;
  }

  const logs: CallLog[] = [];
  const onLog = (line: string, log: CallLog) => {
    logs.push(log);
    say(line);
    save("calls.log", `${line}\n`);
  };
  let provider: Provider;
  if (dry) {
    const fake = deps.fake();
    provider = {
      async chat(request) {
        const answered = await fake.chat(request);
        onLog(logLine(answered.log), answered.log);
        return answered;
      },
    };
  } else {
    deps.loadSettings();
    provider = (deps.client ?? createOpenRouterClient)({
      apiKey: requireSetting("OPENROUTER_API_KEY", env),
      tokenCap: TOKEN_CAP,
      fetcher: deps.fetcher,
      clock: deps.clock,
      onLog,
      onAnswer: (answer) => save("answers.jsonl", `${JSON.stringify(answer)}\n`),
      onWait: say,
    });
  }

  const now = deps.clock?.now ?? Date.now;
  const started = now();
  const outcome = await runDay0({ prepared, apart, chat: provider.chat, store: { load: () => null, save: () => {} }, groupSummary: liveSummary });

  let pass = false;
  let body: string[];
  if (outcome.complete) {
    const asked = await ask(provider, outcome.findings, say);
    const customers = calls.map((c) => ({ id: c.id, name: c.customer, tags: c.tags }));
    const sets = scoreSets(key, outcome, customers, setB.key);
    const judged = judge(sets);
    pass = judged.pass && asked.ok && asked.sentences.length > 0;
    body = [...judged.text, "", ...askSection(asked, outcome.findings), "", ...reported(sets)];
  } else {
    body = unfinished(outcome);
  }

  const verdict = `Live check: ${pass ? "PASS" : "FAIL"}`;
  const text = [
    "# Live check results",
    "",
    "The calls are invented for testing. No real person or company.",
    "",
    ...(dry ? ["**A dry run: every answer below is made up. It says nothing about the AI.**", ""] : []),
    `Run: ${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC. Model: ${MODEL}, through OpenRouter, every request with zdr true and data_collection "deny". Prompt hashes: ${PROMPT_HASH} (extraction), ${ASK_PROMPT_HASH} (ask).`,
    "",
    `**${verdict}.**`,
    "",
    ...body,
    "",
    ...usageTable(logs, (now() - started) / 1000),
    "",
  ].join("\n");

  save("results.md", text);
  say("");
  say(text);
  say(`Saved in ${deps.folder} (git ignores it).`);
  if (publish) {
    deps.publish(text);
    say("Written to docs/day0/LIVE-CHECK-RESULTS.md.");
  }
  say(verdict);
  return pass ? 0 : 1;
}
