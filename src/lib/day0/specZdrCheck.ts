import { loadDemo } from "../../demo/load";
import { viewDemo } from "../../demo/view";
import { specBody } from "../../live/spec";
import { SPEC_ZDR_MODEL } from "../ai/models";
import { OPENROUTER_URL, PROVIDER } from "../ai/openrouter";
import { requireSetting } from "../config";
import { type Deps } from "../live/handler";
import { CODE_HEADER } from "../live/limits";
import { handleSpec } from "../spec/handler";
import { guard } from "./smoke";

// PQ-43: the owner's check of the spec step with the setting SPEC_ZDR on: one spec draft of a demo theme (invented quotes), through the route's
// own code and OpenRouter. It checks where the request went and what it asked for, not only that a draft came back. The limits are held where a
// request leaves: at most six requests, to OpenRouter only (a request to Anthropic is refused, and no Anthropic key is asked for), none whose
// worst case could pass $0.05. docs/day0/PQ-43-ZDR-COMPARISON.md says why this route.

export const SPEC_ZDR_MAX_CALLS = 6;
export const SPEC_ZDR_MAX_USD = 0.05;
const LIVE = "PINQUOTE_LIVE_GO=yes npm run eval -- --spec-zdr";

export type SpecZdrCheck = {
  dry: boolean;
  env: Record<string, string | undefined>;
  /** Reads the owner's settings file into `env`. Called only for a real run that has the go. */
  loadSettings: () => void;
  say: (line: string) => void;
  send: typeof fetch;
};

export async function specZdrCheck({ dry, env, loadSettings, say, send }: SpecZdrCheck): Promise<number> {
  // Read before any settings file, so that a file cannot switch the live run on.
  const go = env.PINQUOTE_LIVE_GO === "yes";
  say(`PQ-43 spec step with zero data retention ${dry ? "(dry run: made-up answers, nothing is sent)" : "(live)"}`);
  say(`plan: 1 spec draft of a demo theme (invented quotes) through OpenRouter, asking for ${SPEC_ZDR_MODEL} on zero-data-retention endpoints only; at most ${SPEC_ZDR_MAX_CALLS} requests and $${SPEC_ZDR_MAX_USD.toFixed(2)}; under a minute`);
  say(`the setting SPEC_ZDR is set to "on" for this check only, inside this program; the site's own setting is not touched`);
  if (!dry && (env.CI || !go)) {
    say(`Nothing was sent. A real run needs PINQUOTE_LIVE_GO=yes, typed by the owner, and never runs in CI. The command: ${LIVE}`);
    return 1;
  }
  if (dry) say(`The live run, typed by the owner: ${LIVE}`);

  const code = "opened-inside-this-process";
  if (!dry) loadSettings();
  // Asked for before anything is sent. No Anthropic key is asked for: the step must not need one.
  const settings = { LIVE_MODE: "on", ACCESS_CODE: code, SPEC_ZDR: "on", OPENROUTER_API_KEY: dry ? "dry-run" : requireSetting("OPENROUTER_API_KEY", env) };

  const lines: string[] = [];
  const log = (line: string) => {
    lines.push(line);
    say(line);
  };
  // What each request was and who answered it, seen as it leaves and as it comes back. Anything but OpenRouter's address is refused.
  const seen: { url: string; model: unknown; provider: unknown; answeredBy: string | null }[] = [];
  const watched: typeof fetch = async (input, init) => {
    const entry = { url: String(input), model: undefined as unknown, provider: undefined as unknown, answeredBy: null as string | null };
    try {
      const body = JSON.parse(String(init?.body)) as { model?: unknown; provider?: unknown };
      [entry.model, entry.provider] = [body.model, body.provider];
    } catch {
      // Not JSON: the guard below decides what to do with it.
    }
    seen.push(entry);
    if (entry.url !== OPENROUTER_URL) {
      say(`Not sent: a request to ${entry.url}, which this check does not use.`);
      throw new Error("a request to an address this check does not use");
    }
    const response = await send(input, init);
    const told = (await response.clone().json().catch(() => null)) as { provider?: unknown } | null;
    entry.answeredBy = typeof told?.provider === "string" ? told.provider : null;
    return response;
  };
  const guarded = guard(watched, say, { calls: SPEC_ZDR_MAX_CALLS, usd: SPEC_ZDR_MAX_USD });
  const [top] = viewDemo(loadDemo()).problems;
  const deps: Deps = { env: settings, counter: { day: "", runs: 0 }, log };
  const checks: { name: string; pass: boolean; said: string }[] = [];

  const real = globalThis.fetch;
  globalThis.fetch = guarded.fetcher;
  const started = Date.now();
  let claims = 0;
  try {
    const response = await handleSpec(new Request("http://localhost/api/spec", { method: "POST", headers: { [CODE_HEADER]: code }, body: specBody(top) }), deps);
    const body = (await response.json()) as { sections?: Record<string, unknown[]> };
    claims = response.ok && body.sections ? Object.values(body.sections).flat().length : 0;
  } finally {
    globalThis.fetch = real;
  }

  checks.push({ name: "spec drafted", pass: claims > 0, said: `${claims} claims on checked quotes` });
  checks.push({ name: "the draft went to OpenRouter only", pass: seen.length > 0 && seen.every((s) => s.url === OPENROUTER_URL), said: `${seen.length} requests, none to Anthropic` });
  checks.push({ name: `it asked for ${SPEC_ZDR_MODEL}`, pass: seen.length > 0 && seen.every((s) => s.model === SPEC_ZDR_MODEL), said: [...new Set(seen.map((s) => String(s.model)))].join(", ") || "nothing was sent" });
  checks.push({ name: "and for zero-data-retention endpoints only", pass: seen.length > 0 && seen.every((s) => JSON.stringify(s.provider) === JSON.stringify(PROVIDER)), said: JSON.stringify(PROVIDER) });
  const providers = [...new Set(seen.map((s) => s.answeredBy).filter((p) => p !== null))];

  const logged = lines.map((line) => /tokens=(\d+)\+(\d+)=.* cost=(\$[\d.]+|unknown)/.exec(line)).filter((match) => match !== null);
  const total = (i: number) => logged.reduce((sum, match) => sum + Number(match[i]), 0);
  const cost = logged.reduce((sum, match) => sum + (match[3] === "unknown" ? 0 : Number(match[3].slice(1))), 0);
  say("");
  for (const check of checks) say(`${check.pass ? "PASS" : "FAIL"}  ${check.name}: ${check.said}`);
  say(providers.length > 0 ? `OpenRouter says the draft was answered by ${providers.join(", ")}. Compare it with the zero-data-retention list: https://openrouter.ai/api/v1/endpoints/zdr` : "OpenRouter did not say which provider answered.");
  say(`requests ${guarded.sent.length} of at most ${SPEC_ZDR_MAX_CALLS}; tokens ${total(1)} in, ${total(2)} out; time ${((Date.now() - started) / 1000).toFixed(0)} seconds`);
  say(`cost: $${cost.toFixed(4)} (worst case allowed for what was sent: $${guarded.sent.reduce((sum, s) => sum + s.worstUsd, 0).toFixed(4)})`);
  const pass = checks.every((check) => check.pass);
  say(`Spec ZDR check: ${pass ? "PASS" : "FAIL"}`);
  return pass ? 0 : 1;
}
