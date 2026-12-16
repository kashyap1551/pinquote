import { afterEach, describe, expect, it, vi } from "vitest";
import { ANTHROPIC_URL } from "@/lib/ai/anthropic";
import { MODEL, SPEC_ZDR_MODEL, STEPS, type Step } from "@/lib/ai/models";
import { OPENROUTER_URL, PROVIDER } from "@/lib/ai/openrouter";
import { pickProvider, providerOf, specZdr } from "@/lib/ai/provider";
import { handleAsk } from "@/lib/ask/handler";
import { handleLive, type Deps } from "@/lib/live/handler";
import { CODE_HEADER } from "@/lib/live/limits";
import { handleSpec } from "@/lib/spec/handler";
import { parseTranscript } from "@/lib/transcript/parse";
import { CALL_ONE } from "./fixtures/live";

// PQ-43: the setting SPEC_ZDR sends the spec draft through OpenRouter to Claude Haiku 5.5 on zero-data-retention endpoints only, instead of to
// Anthropic. It is off unless it is exactly "on", it fails closed, and it moves no other step. The network is a stand-in; nothing is sent.

const CODE = "invented-code-0123456789";
const env = { LIVE_MODE: "on", ACCESS_CODE: CODE, OPENROUTER_API_KEY: "invented-openrouter-key", ANTHROPIC_API_KEY: "invented-anthropic-key" };
const MESSAGES = `${ANTHROPIC_URL}/v1/messages`;
const STEP_NAMES = Object.keys(STEPS) as Step[];
const QUOTE = "The export keeps failing every Friday";

const post = (path: string, body: object) => new Request(`http://localhost${path}`, { method: "POST", headers: { [CODE_HEADER]: CODE }, body: JSON.stringify(body) });
const ROUTES = {
  live: [handleLive, () => post("/api/live", { calls: [{ customer: "Noor", lines: parseTranscript(CALL_ONE).lines.map(({ speaker, text }) => ({ speaker, text })) }] })],
  ask: [handleAsk, () => post("/api/ask", { question: "Why does it fail?", quotes: [{ id: "F1", text: QUOTE }] })],
  spec: [handleSpec, () => post("/api/spec", { theme: "Exports", quotes: [{ id: "F1", kind: "pain", severity: "major", text: QUOTE }] })],
} as const;

type Sent = { url: string; body: Record<string, unknown> };

/** Both services, answering here. `openRouter` can be made to answer with an error, as OpenRouter does when no endpoint fits the request. */
function network(openRouter: "ok" | "no endpoint" = "ok") {
  const sent: Sent[] = [];
  vi.stubGlobal("fetch", (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    sent.push({ url, body: JSON.parse(String(init?.body)) as Record<string, unknown> });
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
    if (url === MESSAGES) return Response.json({ id: "msg_1", type: "message", role: "assistant", model: "claude-haiku-5-5", content: [{ type: "text", text: answer }], stop_reason: "end_turn", stop_sequence: null, usage: { input_tokens: 10, output_tokens: 5 } });
    if (openRouter === "no endpoint") return Response.json({ error: { code: 404, message: "No endpoints found matching your data policy" } }, { status: 404 });
    return Response.json({ choices: [{ message: { content: answer }, finish_reason: "stop" }], usage: { prompt_tokens: 1, completion_tokens: 1 } });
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

describe("the setting is off unless it is exactly on", () => {
  it.each([undefined, "", " ", "off", "yes", "1", "true", "ON", "on please", "onn"])("%j leaves the spec step with Anthropic", (value) => {
    const settings = value === undefined ? env : { ...env, SPEC_ZDR: value };
    expect(specZdr(settings)).toBe(false);
    expect(providerOf("spec", settings)).toBe("anthropic");
  });

  it("is on for on, with spaces round it", () => {
    for (const value of ["on", " on "]) expect([specZdr({ SPEC_ZDR: value }), providerOf("spec", { SPEC_ZDR: value })]).toEqual([true, "openrouter"]);
  });

  it("changes no other step's provider, on or off", () => {
    for (const step of STEP_NAMES.filter((s) => s !== "spec")) expect(providerOf(step, { ...env, SPEC_ZDR: "on" })).toBe(providerOf(step, env));
  });

  it("is off by default: the table's spec step is still Claude Haiku 5.5 at Anthropic", () => {
    expect(STEPS.spec).toEqual({ provider: "anthropic", model: "claude-haiku-5-5" });
  });
});

describe("a spec draft with the setting off", () => {
  it("goes to Anthropic with claude-haiku-5-5 and nowhere else, as before", async () => {
    const sent = network();
    expect((await visit("spec", env)).status).toBe(200);
    expect(sent.map((s) => [s.url, s.body.model])).toEqual([[MESSAGES, "claude-haiku-5-5"]]);
  });
});

describe("a spec draft with the setting on", () => {
  const on = { ...env, SPEC_ZDR: "on" };

  it("goes to OpenRouter only, to Claude Haiku 5.5, asking for zero-data-retention endpoints only", async () => {
    const sent = network();
    expect((await visit("spec", on)).status).toBe(200);
    expect(sent).toHaveLength(1);
    expect(sent[0].url).toBe(OPENROUTER_URL);
    expect(sent[0].body.model).toBe(SPEC_ZDR_MODEL);
    expect(SPEC_ZDR_MODEL).toBe("anthropic/claude-haiku-5.5");
    expect(sent[0].body.provider).toEqual({ data_collection: "deny", zdr: true });
    expect(sent[0].body.provider).toEqual(PROVIDER);
    expect(sent.some((s) => s.url === MESSAGES)).toBe(false);
  });

  it("needs the OpenRouter key and not the Anthropic one", async () => {
    const sent = network();
    expect((await visit("spec", { ...on, ANTHROPIC_API_KEY: "" })).status).toBe(200);
    expect(sent.map((s) => s.url)).toEqual([OPENROUTER_URL]);
    const lines: string[] = [];
    const refused = await visit("spec", { ...on, OPENROUTER_API_KEY: "" }, lines);
    expect([refused.status, refused.body.error]).toEqual([503, "not_set_up"]);
    expect(lines.join()).toContain("OPENROUTER_API_KEY is not set");
    expect(lines.join()).not.toContain("invented-");
    expect(sent).toHaveLength(1);
    expect(pickProvider(["spec"], { OPENROUTER_API_KEY: "invented-openrouter-key", SPEC_ZDR: "on" })).toEqual({ spec: { name: "openrouter", apiKey: "invented-openrouter-key" } });
  });

  it("fails closed: when no endpoint fits, the draft fails and nothing goes to Anthropic", async () => {
    const sent = network("no endpoint");
    const result = await visit("spec", on);
    expect(result.status).not.toBe(200);
    expect(sent.length).toBeGreaterThan(0);
    for (const { url } of sent) expect(url).toBe(OPENROUTER_URL);
  });

  it("moves no other route: finding themes and asking use the usual model, as with the setting off", async () => {
    for (const route of ["live", "ask"] as const) {
      const off = network();
      expect((await visit(route, env)).status).toBe(200);
      const before = off.map((s) => [s.url, s.body.model]);
      vi.unstubAllGlobals();
      const sent = network();
      expect((await visit(route, on)).status).toBe(200);
      expect(sent.map((s) => [s.url, s.body.model])).toEqual(before);
      vi.unstubAllGlobals();
    }
  });

  it("uses the ZDR model through OpenRouter also when the kill switch is on, while the other routes keep the usual model", async () => {
    const sent = network();
    const both = { ...on, AI_PROVIDER: "openrouter" };
    for (const route of ["live", "ask", "spec"] as const) expect((await visit(route, both)).status).toBe(200);
    expect(sent.map((s) => s.url)).toEqual([OPENROUTER_URL, OPENROUTER_URL, OPENROUTER_URL, OPENROUTER_URL]);
    expect(sent.map((s) => s.body.model)).toEqual([MODEL, MODEL, MODEL, SPEC_ZDR_MODEL]);
  });

  it("never uses a batch or any address but OpenRouter's", async () => {
    const sent = network();
    for (const route of ["live", "ask", "spec"] as const) await visit(route, on);
    for (const { url } of sent) expect(url).toBe(OPENROUTER_URL);
    expect(sent.some((s) => s.url === MESSAGES)).toBe(false);
  });
});
