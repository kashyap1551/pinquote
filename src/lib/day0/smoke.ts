import { loadDemo } from "../../demo/load";
import { viewDemo } from "../../demo/view";
import { askBody } from "../../live/ask";
import { specBody } from "../../live/spec";
import { ANTHROPIC_URL } from "../ai/anthropic";
import { estimateTokens } from "../ai/groq";
import { CLAUDE_PRICES, OPENROUTER_CEILING_PER_MILLION_USD as CEILING, STEPS, type ClaudeModel } from "../ai/models";
import { OPENROUTER_URL } from "../ai/openrouter";
import { handleAsk } from "../ask/handler";
import { requireSetting } from "../config";
import { handleLive, type Deps } from "../live/handler";
import { CODE_HEADER } from "../live/limits";
import { handleSpec } from "../spec/handler";
import { parseTranscript } from "../transcript/parse";
import { readFixtures } from "./key";
import { QUESTION } from "./liveCheck";

// PQ-28, Phase B: one walk down live mode's path with the table of models.ts, on invented calls only: one call read and grouped, one spec
// draft of a demo theme, one question over its quotes. Four requests, one to spare. The limits are held where a request leaves: at most
// five, to the two live addresses only, and none whose worst case could pass $0.10. The routes' own code runs here; no server is involved.

export const SMOKE_MAX_CALLS = 5;
export const SMOKE_MAX_USD = 0.1;

export const MESSAGES_URL = `${ANTHROPIC_URL}/v1/messages`;

type Sent = { url: string; model: string; worstUsd: number };

/** A fetch that lets nothing past the limits. A refused request is not sent; the client that made it reports a failure. */
export function guard(send: typeof fetch, say: (line: string) => void, limits = { calls: SMOKE_MAX_CALLS, usd: SMOKE_MAX_USD }) {
  const sent: Sent[] = [];
  const fetcher: typeof fetch = async (input, init) => {
    const url = String(input);
    const text = String(init?.body);
    const refuse = (why: string): never => {
      say(`Not sent: ${why}.`);
      throw new Error(why);
    };
    if (url !== OPENROUTER_URL && url !== MESSAGES_URL) refuse("a request to an address live mode does not use");
    const { model, max_tokens } = JSON.parse(text) as { model: string; max_tokens: number };
    const claude = url === MESSAGES_URL ? CLAUDE_PRICES[model as ClaudeModel] : undefined;
    // The input guessed high and priced at its dearest (a cache write), and every token of the answer's limit used.
    const price = claude ? { input: claude.cacheWrite, output: claude.output } : { input: CEILING.prompt, output: CEILING.completion };
    const worstUsd = (estimateTokens(text) * 1.35 * price.input + max_tokens * price.output) / 1_000_000;
    if (sent.length >= limits.calls) refuse(`the run's limit of ${limits.calls} requests is used up`);
    if (!(sent.reduce((sum, s) => sum + s.worstUsd, 0) + worstUsd <= limits.usd)) refuse(`the run could pass $${limits.usd.toFixed(2)}`);
    sent.push({ url, model, worstUsd });
    return send(input, init);
  };
  return { fetcher, sent };
}

export type Smoke = {
  dry: boolean;
  env: Record<string, string | undefined>;
  /** Reads the owner's settings file into `env`. Called only for a real run that has the go. */
  loadSettings: () => void;
  say: (line: string) => void;
  /** What a request is sent with. */
  send: typeof fetch;
};

export async function smoke({ dry, env, loadSettings, say, send }: Smoke): Promise<number> {
  // Read before any settings file, so that a file cannot switch the live run on.
  const go = env.PINQUOTE_LIVE_GO === "yes";
  say(`PQ-28 smoke test ${dry ? "(dry run: made-up answers, nothing is sent)" : "(live)"}`);
  say(`table: ${Object.entries(STEPS).map(([step, s]) => `${step} = ${s.model} (${s.provider})`).join(", ")}`);
  say(`plan: 1 invented call read and grouped, 1 spec draft, 1 question; at most ${SMOKE_MAX_CALLS} requests and $${SMOKE_MAX_USD.toFixed(2)}; under two minutes`);
  if (!dry && (env.CI || !go)) {
    say("Nothing was sent. A real run needs PINQUOTE_LIVE_GO=yes, typed by the owner, and never runs in CI.");
    return 1;
  }

  const code = "opened-inside-this-process";
  if (!dry) loadSettings();
  // Both keys are asked for before anything is sent. The kill switch is left out on purpose: the table is what is tested.
  const settings = {
    LIVE_MODE: "on",
    ACCESS_CODE: code,
    OPENROUTER_API_KEY: dry ? "dry-run" : requireSetting("OPENROUTER_API_KEY", env),
    ANTHROPIC_API_KEY: dry ? "dry-run" : requireSetting("ANTHROPIC_API_KEY", env),
  };

  const lines: string[] = [];
  const log = (line: string) => {
    lines.push(line);
    say(line);
  };
  const guarded = guard(send, say);
  const call = async (handle: (request: Request, deps: Deps) => Promise<Response>, path: string, body: string) => {
    const response = await handle(new Request(`http://localhost${path}`, { method: "POST", headers: { [CODE_HEADER]: code }, body }), { env: settings, counter: { day: "", runs: 0 }, log });
    return { ok: response.ok, body: (await response.json()) as Record<string, never> };
  };
  const checks: { name: string; pass: boolean; said: string }[] = [];

  const [fixture] = readFixtures().calls;
  const transcript = parseTranscript(fixture.text);
  const demo = loadDemo();
  const [top] = viewDemo(demo).problems;

  const real = globalThis.fetch;
  globalThis.fetch = guarded.fetcher;
  const started = Date.now();
  try {
    const live = await call(handleLive, "/api/live", JSON.stringify({ calls: [{ customer: fixture.customer, lines: transcript.lines.map(({ speaker, text }) => ({ speaker, text })) }] }));
    const found = live.ok ? (live.body as unknown as { calls: { findings: unknown[] }[] }).calls[0].findings.length : 0;
    checks.push({ name: "call read and grouped", pass: found > 0, said: `${found} findings with a checked quote` });

    const spec = await call(handleSpec, "/api/spec", specBody(top));
    const claims = spec.ok ? Object.values((spec.body as unknown as { sections: Record<string, unknown[]> }).sections).flat().length : 0;
    checks.push({ name: "spec drafted", pass: claims > 0, said: `${claims} claims on checked quotes` });

    const ask = await call(handleAsk, "/api/ask", askBody(QUESTION, null, top.items));
    const sentences = ask.ok ? (ask.body as unknown as { sentences: unknown[] }).sentences.length : 0;
    checks.push({ name: "question answered", pass: sentences > 0, said: `${sentences} sentences on checked quotes` });
  } finally {
    globalThis.fetch = real;
  }

  const toClaude = guarded.sent.filter((s) => s.url === MESSAGES_URL).map((s) => s.model);
  checks.push({ name: "only the spec went to Anthropic", pass: toClaude.length >= 1 && toClaude.every((m) => m === STEPS.spec.model) && lines.filter((l) => l.includes("model=claude")).every((l) => l.includes("step=spec ")), said: `${toClaude.length} of ${guarded.sent.length} requests` });

  const logged = lines.map((line) => /tokens=(\d+)\+(\d+)=.* cost=(\$[\d.]+|unknown)/.exec(line)).filter((match) => match !== null);
  const total = (i: number) => logged.reduce((sum, match) => sum + Number(match[i]), 0);
  const cost = logged.reduce((sum, match) => sum + (match[3] === "unknown" ? 0 : Number(match[3].slice(1))), 0);
  const unknown = logged.filter((match) => match[3] === "unknown").length;
  say("");
  for (const check of checks) say(`${check.pass ? "PASS" : "FAIL"}  ${check.name}: ${check.said}`);
  say(`requests ${guarded.sent.length} of at most ${SMOKE_MAX_CALLS}; tokens ${total(1)} in, ${total(2)} out; time ${((Date.now() - started) / 1000).toFixed(0)} seconds`);
  say(`cost: $${cost.toFixed(4)}${unknown > 0 ? ` and ${unknown} steps of unknown cost` : ""} (worst case allowed for what was sent: $${guarded.sent.reduce((sum, s) => sum + s.worstUsd, 0).toFixed(4)})`);
  const pass = checks.every((check) => check.pass);
  say(`Smoke test: ${pass ? "PASS" : "FAIL"}`);
  return pass ? 0 : 1;
}
