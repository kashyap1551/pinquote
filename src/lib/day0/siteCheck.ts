import sample from "../../demo/sample.json";
import { loadDemo } from "../../demo/load";
import { viewDemo } from "../../demo/view";
import { readSpec, specBody } from "../../live/spec";
import { HEAR_SYSTEM, MAX_HEAR_TOKENS } from "../ai/audioPrompts";
import { estimateTokens } from "../ai/groq";
import { CLAUDE_LIMITS, CLAUDE_PRICES, OPENROUTER_CEILING_PER_MILLION_USD as CEILING, STEPS, VOXTRAL_USD_PER_AUDIO_SECOND, type ClaudeModel } from "../ai/models";
import type { Marked } from "../audio/units";
import { cutPieces, encodeWav, secondsOf } from "../audio/wav";
import { CODE_HEADER, CONSENT_HEADER, PIECE_SECONDS, SPEC_PATH, TRANSCRIBE_PATH } from "../live/limits";
import { SPEC_SYSTEM } from "../spec/prompt";
import { BARS, compare } from "./audioEval";

// PQ-37: one walk down live mode's path on the LIVE SITE, typed by the owner: the invented sample recording uploaded (the path of "Add
// calls"), and a spec draft of the demo's top theme. The calls are made with the site's own routes and the site's own keys; the owner's
// access code is typed at the terminal, goes only in a header to the two addresses below, and is never printed, saved or put in a log line.
// The limits are held where a request leaves: nothing but POST to those two addresses, at most four requests, and none that could take the
// run's worst case past $0.20.

export const SITE = "https://pinquote.vercel.app";
export const SITE_MAX_USD = 0.2;
export const SITE_MAX_REQUESTS = 4;
/** The sample is 43 seconds; a longer sound is refused before anything is sent. */
export const SITE_MAX_AUDIO_SECONDS = 60;

/** The list price of the sound is taken three times over, in case it has moved since it was read. */
const PRICE_HEADROOM = 3;
/** The server asks a service again once when an answer cannot be used. */
const TRIES = 2;

/** What a request could cost at the most, by the route it goes to. The input is guessed high, and every token of the answer's limit is used. */
export function worstCase(seconds: number, spec: string) {
  const piece = (TRIES * (estimateTokens(HEAR_SYSTEM) * 1.35 * CEILING.prompt + MAX_HEAR_TOKENS * CEILING.completion)) / 1_000_000;
  const hearing = (piece * Math.ceil(seconds / PIECE_SECONDS)) + TRIES * seconds * VOXTRAL_USD_PER_AUDIO_SECOND * PRICE_HEADROOM;
  const claude = CLAUDE_PRICES[STEPS.spec.model as ClaudeModel];
  const drafting = (TRIES * (estimateTokens(SPEC_SYSTEM + spec) * 1.35 * claude.cacheWrite + CLAUDE_LIMITS.spec.maxTokens * claude.output)) / 1_000_000;
  return { hearing, drafting, total: hearing + drafting, perPiece: piece + (TRIES * Math.min(seconds, PIECE_SECONDS) * VOXTRAL_USD_PER_AUDIO_SECOND * PRICE_HEADROOM) };
}

type Sent = { path: string; worstUsd: number };

/** A fetch that lets nothing past the limits. A refused request is not sent; whoever made it sees a failure. */
export function siteGuard(send: typeof fetch, say: (line: string) => void, price: Record<string, number>, site = SITE, limits = { calls: SITE_MAX_REQUESTS, usd: SITE_MAX_USD }) {
  const sent: Sent[] = [];
  const fetcher: typeof fetch = async (input, init) => {
    const url = new URL(String(input));
    const refuse = (why: string): never => {
      say(`Not sent: ${why}.`);
      throw new Error(why);
    };
    if (url.origin !== new URL(site).origin || !(url.pathname in price) || (init?.method ?? "GET") !== "POST") refuse("a request to anything but the two routes of the site, by POST");
    const worstUsd = price[url.pathname];
    if (sent.length >= limits.calls) refuse(`the run's limit of ${limits.calls} requests is used up`);
    if (!(sent.reduce((sum, s) => sum + s.worstUsd, 0) + worstUsd <= limits.usd)) refuse(`the run could pass $${limits.usd.toFixed(2)}`);
    sent.push({ path: url.pathname, worstUsd });
    return send(input, init);
  };
  return { fetcher, sent };
}

export type SiteCheck = {
  dry: boolean;
  env: Record<string, string | undefined>;
  say: (line: string) => void;
  /** What a request is sent with. */
  send: typeof fetch;
  /** The access code, typed by the owner. Called only for a live run that has the go. */
  ask: () => Promise<string>;
  /** The sample recording as 16 kHz mono samples, or null when it could not be read. */
  recording: () => Int16Array | null;
  site?: string;
};

export async function siteCheck({ dry, env, say, send, ask, recording, site = SITE }: SiteCheck): Promise<number> {
  // Read before anything else, so that nothing can switch the live run on.
  const go = env.PINQUOTE_LIVE_GO === "yes";
  const samples = recording();
  if (!samples) {
    say("The sample recording could not be read, so nothing was sent.");
    return 1;
  }
  const seconds = secondsOf(samples.length);
  const [top] = viewDemo(loadDemo()).problems;
  const body = specBody(top);
  const worst = worstCase(seconds, body);

  say(`Live site check ${dry ? "(dry run: made-up answers, nothing is sent)" : "(live)"}: ${new URL(site).host}`);
  say("plan: the invented sample recording uploaded as on \"Add calls\", then a spec draft of the demo's top theme; invented words only");
  say(`recording: ${seconds.toFixed(0)} seconds; requests: at most ${SITE_MAX_REQUESTS}; usually about $${(seconds * VOXTRAL_USD_PER_AUDIO_SECOND + 0.001).toFixed(3)} in all`);
  say(`most it could cost: recording $${worst.hearing.toFixed(3)} + spec $${worst.drafting.toFixed(3)} = $${worst.total.toFixed(3)}, cap $${SITE_MAX_USD.toFixed(2)}`);
  if (seconds > SITE_MAX_AUDIO_SECONDS) {
    say(`Nothing was sent: the recording is longer than ${SITE_MAX_AUDIO_SECONDS} seconds.`);
    return 1;
  }
  if (!(worst.total < SITE_MAX_USD)) {
    say(`Nothing was sent: the run could pass $${SITE_MAX_USD.toFixed(2)}.`);
    return 1;
  }
  if (!dry && (env.CI || !go)) {
    say("Nothing was sent. A real run needs PINQUOTE_LIVE_GO=yes, typed by the owner, and never runs in CI.");
    return 1;
  }

  let code = "dry-run-code";
  if (!dry) {
    try {
      code = (await ask()).trim();
    } catch (error) {
      say(error instanceof Error ? error.message : "The access code was not typed. Nothing was sent.");
      return 1;
    }
    if (!code) {
      say("No code was typed. Nothing was sent.");
      return 1;
    }
  }

  const guarded = siteGuard(send, say, { [TRANSCRIBE_PATH]: worst.perPiece, [SPEC_PATH]: worst.drafting }, site);
  /** The answer, or why there is none. What the site says is shown only when it does not hold the code. */
  const post = async (path: string, headers: Record<string, string>, payload: BodyInit): Promise<{ ok: true; answer: unknown } | { ok: false; why: string }> => {
    try {
      const response = await guarded.fetcher(`${site}${path}`, { method: "POST", headers: { ...headers, [CODE_HEADER]: code }, body: payload, signal: AbortSignal.timeout(120_000) });
      const answer: unknown = await response.json().catch(() => null);
      if (response.ok) return { ok: true, answer };
      const said = typeof (answer as { message?: unknown } | null)?.message === "string" ? (answer as { message: string }).message : "";
      return { ok: false, why: `the site refused it (status ${response.status})${said && !said.includes(code) ? `: ${said}` : ""}` };
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      return { ok: false, why: message.includes(code) ? "the request failed" : `the request did not go through${message ? ` (${message})` : ""}` };
    }
  };

  const checks: { name: string; pass: boolean; said: string }[] = [];
  const started = Date.now();

  const heard: { text: string; role?: Marked["role"] }[] = [];
  let failure = "";
  for (const piece of cutPieces(samples, PIECE_SECONDS)) {
    const result = await post(TRANSCRIBE_PATH, { "Content-Type": "audio/wav", [CONSENT_HEADER]: "yes" }, encodeWav(piece));
    if (!result.ok) {
      failure = result.why;
      break;
    }
    const units = (result.answer as { units?: { text: string; role?: Marked["role"] }[] } | null)?.units;
    if (!Array.isArray(units)) {
      failure = "the answer was not one of the site's";
      break;
    }
    heard.push(...units);
  }
  if (failure || heard.length === 0) {
    checks.push({ name: "recording written down", pass: false, said: failure || "no sentence came back" });
  } else if (!heard.every((unit): unit is Marked => unit.role !== undefined)) {
    checks.push({ name: "recording written down", pass: false, said: "some sentences came back with no speaker, so the site is not on its default way for recordings" });
  } else {
    const result = compare(sample.units as Marked[], heard);
    checks.push({ name: "recording written down", pass: heard.length > 0, said: `${heard.length} sentences` });
    checks.push({ name: "words heard right", pass: result.accuracy >= BARS.words, said: `${(result.accuracy * 100).toFixed(1)}% (bar ${BARS.words * 100}%)` });
    checks.push({ name: "speakers right", pass: result.speakers >= BARS.speakers, said: `${(result.speakers * 100).toFixed(1)}% of the words heard (bar ${BARS.speakers * 100}%)` });
  }

  const drafted = await post(SPEC_PATH, { "Content-Type": "application/json" }, body);
  if (!drafted.ok) checks.push({ name: "spec drafted", pass: false, said: drafted.why });
  else {
    try {
      const spec = readSpec(drafted.answer);
      const given = new Set(top.items.map((finding) => finding.id));
      const claims = Object.values(spec.sections).flat();
      const stray = claims.filter((claim) => claim.ids.length === 0 || claim.ids.some((id) => !given.has(id))).length;
      checks.push({ name: "spec drafted", pass: claims.length > 0 && stray === 0, said: `${claims.length} claims, each on a quote that was sent; ${spec.dropped} more left out by the site's check${stray > 0 ? `; ${stray} cite a quote that was not sent` : ""}` });
    } catch {
      checks.push({ name: "spec drafted", pass: false, said: "the answer was not one of the site's" });
    }
  }

  say("");
  for (const check of checks) say(`${check.pass ? "PASS" : "FAIL"}  ${check.name}: ${check.said}`);
  say(`requests ${guarded.sent.length} of at most ${SITE_MAX_REQUESTS}; time ${((Date.now() - started) / 1000).toFixed(0)} seconds`);
  say(`cost: not known to this run, which only sees answers. Worst case allowed for what was sent: $${guarded.sent.reduce((sum, s) => sum + s.worstUsd, 0).toFixed(3)}. The real figures are on OpenRouter's Activity page and in Anthropic's console.`);
  const pass = checks.length > 0 && checks.every((check) => check.pass);
  say(dry ? `Dry run: ${pass ? "the steps ran" : "a step failed"}. Nothing reached the site.` : `Site check: ${pass ? "PASS" : "FAIL"}`);
  return pass ? 0 : 1;
}
