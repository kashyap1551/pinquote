import { afterEach, describe, expect, it, vi } from "vitest";
import { ANTHROPIC_URL } from "@/lib/ai/anthropic";
import { MODEL, STEPS, type Step } from "@/lib/ai/models";
import { OPENROUTER_URL } from "@/lib/ai/openrouter";
import { pickProvider, providerOf } from "@/lib/ai/provider";
import { handleAsk } from "@/lib/ask/handler";
import { handleLive, type Deps } from "@/lib/live/handler";
import { CODE_HEADER } from "@/lib/live/limits";
import { handleSpec } from "@/lib/spec/handler";
import { parseTranscript } from "@/lib/transcript/parse";
import { CALL_ONE } from "./fixtures/live";

// One model per step (PQ-28): the table, the kill switch, and where each route of live mode really sends. The network is a stand-in.

const CODE = "invented-code-0123456789";
const env = { LIVE_MODE: "on", ACCESS_CODE: CODE, OPENROUTER_API_KEY: "invented-openrouter-key", ANTHROPIC_API_KEY: "invented-anthropic-key" };
const MESSAGES = `${ANTHROPIC_URL}/v1/messages`;
const STEP_NAMES = Object.keys(STEPS) as Step[];

const post = (path: string, body: object) => new Request(`http://localhost${path}`, { method: "POST", headers: { [CODE_HEADER]: CODE }, body: JSON.stringify(body) });
const QUOTE = "The export keeps failing every Friday";
const ROUTES = {
  live: [handleLive, () => post("/api/live", { calls: [{ customer: "Noor", lines: parseTranscript(CALL_ONE).lines.map(({ speaker, text }) => ({ speaker, text })) }] })],
  ask: [handleAsk, () => post("/api/ask", { question: "Why does it fail?", quotes: [{ id: "F1", text: QUOTE }] })],
  spec: [handleSpec, () => post("/api/spec", { theme: "Exports", quotes: [{ id: "F1", kind: "pain", severity: "major", text: QUOTE }] })],
} as const;

/** Both services, answering here. OpenRouter's extraction finds one quote, so that the grouping step runs too. */
function network() {
  const sent: { url: string; body: Record<string, unknown> }[] = [];
  vi.stubGlobal("fetch", (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const body = JSON.parse(String(init?.body)) as { messages: { content: string }[] };
    sent.push({ url, body });
    const answer = JSON.stringify({
      findings: [{ kind: "pain", severity: "major", summary: "The export fails.", quote: QUOTE, lines: ["L2"] }],
      themes: [{ name: "Exports", finding_ids: ["F1"] }],
      sentences: [],
      problem: [],
      stories: [],
      metric: [],
      risks: [],
      questions: [],
    });
    return url === MESSAGES
      ? Response.json({ id: "msg_1", type: "message", role: "assistant", model: "claude-haiku-5-5", content: [{ type: "text", text: answer }], stop_reason: "end_turn", stop_sequence: null, usage: { input_tokens: 10, output_tokens: 5 } })
      : Response.json({ choices: [{ message: { content: answer }, finish_reason: "stop" }], usage: { prompt_tokens: 1, completion_tokens: 1 } });
  }) as typeof fetch);
  return sent;
}

async function visit(route: keyof typeof ROUTES, settings: Record<string, string>, lines: string[] = []) {
  const [handle, request] = ROUTES[route];
  const deps: Deps = { env: settings, counter: { day: "", runs: 0 }, log: (line) => lines.push(line) };
  const response = await handle(request(), deps);
  return { status: response.status, body: (await response.json()) as { error?: string } };
}

afterEach(() => vi.unstubAllGlobals());

describe("the table", () => {
  it("gives the spec draft and the speaker marks to Claude Haiku 5.5 and every other step to the current model through OpenRouter", () => {
    expect(STEPS).toEqual({
      extract: { provider: "openrouter", model: MODEL },
      group: { provider: "openrouter", model: MODEL },
      ask: { provider: "openrouter", model: MODEL },
      spec: { provider: "anthropic", model: "claude-haiku-5-5" },
      label: { provider: "anthropic", model: "claude-haiku-5-5" },
      moments: { provider: "anthropic", model: "claude-haiku-5-5" },
      problems: { provider: "anthropic", model: "claude-haiku-5-5" },
    });
    expect(MODEL).toBe("openai/gpt-oss-120b");
  });
});

describe("the kill switch, AI_PROVIDER", () => {
  it("is off when unset or empty: each step is as the table says", () => {
    for (const settings of [env, { ...env, AI_PROVIDER: " " }]) {
      expect(STEP_NAMES.map((step) => providerOf(step, settings))).toEqual(STEP_NAMES.map((step) => STEPS[step].provider));
    }
  });

  // "anthropic" was how PQ-27 switched Claude on: left over, it now switches it off.
  it.each(["openrouter", "OpenRouter", "off", "anthropic"])("puts every step back on OpenRouter when it is %s, and needs no Anthropic key", (word) => {
    const picked = pickProvider(STEP_NAMES, { OPENROUTER_API_KEY: "invented-openrouter-key", AI_PROVIDER: word });
    expect(picked).toEqual(Object.fromEntries(STEP_NAMES.map((step) => [step, { name: "openrouter", apiKey: "invented-openrouter-key" }])));
  });
});

describe("live mode's requests", () => {
  it.each([
    ["live", [OPENROUTER_URL, OPENROUTER_URL], MODEL],
    ["ask", [OPENROUTER_URL], MODEL],
    ["spec", [MESSAGES], "claude-haiku-5-5"],
  ] as const)("from the %s route go where the table says", async (route, urls, model) => {
    const sent = network();
    expect((await visit(route, env)).status).toBe(200);
    expect(sent.map((s) => s.url)).toEqual(urls);
    expect(sent.map((s) => s.body.model)).toEqual(urls.map(() => model));
  });

  it("all go to OpenRouter with the switch on", async () => {
    const sent = network();
    for (const route of ["live", "ask", "spec"] as const) expect((await visit(route, { ...env, AI_PROVIDER: "openrouter" })).status).toBe(200);
    expect(sent.map((s) => s.url)).toEqual([OPENROUTER_URL, OPENROUTER_URL, OPENROUTER_URL, OPENROUTER_URL]);
  });

  it("without the Anthropic key: no spec draft, nothing sent for it, and the other routes work", async () => {
    const sent = network();
    const lines: string[] = [];
    const without = { ...env, ANTHROPIC_API_KEY: "" };
    const refused = await visit("spec", without, lines);
    expect([refused.status, refused.body.error]).toEqual([503, "not_set_up"]);
    expect(lines.join()).toContain("ANTHROPIC_API_KEY is not set");
    expect(lines.join()).not.toContain("invented-");
    expect(sent).toHaveLength(0);
    expect((await visit("ask", without)).status).toBe(200);
    expect((await visit("live", without)).status).toBe(200);
  });

  // The owner's rule: live traffic never uses the Batch API, which keeps what it is sent. anthropic.test.ts also reads the source for it.
  it("never use a batch, whatever the switch says", async () => {
    const sent = network();
    for (const settings of [env, { ...env, AI_PROVIDER: "openrouter" }]) for (const route of ["live", "ask", "spec"] as const) await visit(route, settings);
    expect(sent.length).toBeGreaterThan(0);
    for (const { url } of sent) expect([OPENROUTER_URL, MESSAGES]).toContain(url);
  });
});
