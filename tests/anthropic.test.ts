import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { anthropicClient, anthropicSend, ANTHROPIC_URL } from "@/lib/ai/anthropic";
import { claudeParams } from "@/lib/ai/claude";
import { CLAUDE_STEPS } from "@/lib/ai/models";
import { OPENROUTER_URL } from "@/lib/ai/openrouter";
import { pickProvider } from "@/lib/ai/provider";
import { groupingSchema } from "@/lib/ai/schemas";
import { handleAsk } from "@/lib/ask/handler";
import { scanFiles } from "@/lib/build/scan";
import type { Counter } from "@/lib/live/handler";
import { CODE_HEADER } from "@/lib/live/limits";

// Claude connected (PQ-27), through Anthropic's real SDK with a stand-in for the network: nothing leaves this computer.

const CODE = "invented-code-0123456789";
const env = { LIVE_MODE: "on", ACCESS_CODE: CODE, OPENROUTER_API_KEY: "invented-openrouter-key" };
const claude = { ...env, AI_PROVIDER: "anthropic", ANTHROPIC_API_KEY: "invented-anthropic-key" };
const fresh = (): Counter => ({ day: "", runs: 0 });
const ask = () =>
  new Request("http://localhost/api/ask", { method: "POST", headers: { [CODE_HEADER]: CODE }, body: JSON.stringify({ question: "Why does it fail?", quotes: [{ id: "F1", text: "The export fails." }] }) });

const message = (text: string) =>
  Response.json({ id: "msg_1", type: "message", role: "assistant", model: "claude-sonnet-5-5", content: [{ type: "text", text }], stop_reason: "end_turn", stop_sequence: null, usage: { input_tokens: 10, output_tokens: 5 } });
/** The service's answer when it is busy. The wait it asks for is a millisecond, so that the test does not wait. */
const busy = (status: number) => Response.json({ type: "error", error: { type: "overloaded_error", message: "the export fails" } }, { status, headers: { "retry-after-ms": "1" } });

function network(...answers: (() => Response)[]) {
  const sent: { url: string; headers: Headers; body: Record<string, unknown> }[] = [];
  const fetcher = (async (input: RequestInfo | URL, init?: RequestInit) => {
    sent.push({ url: String(input), headers: new Headers(init?.headers), body: JSON.parse(String(init?.body)) });
    return answers[Math.min(sent.length, answers.length) - 1]();
  }) as typeof fetch;
  return { fetcher, sent };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("which AI live mode asks", () => {
  it("is OpenRouter unless the setting says otherwise", () => {
    expect(pickProvider(env)).toEqual({ name: "openrouter", apiKey: "invented-openrouter-key" });
    expect(pickProvider({ ...env, ANTHROPIC_API_KEY: "x" })).toMatchObject({ name: "openrouter" });
    expect(pickProvider(claude)).toEqual({ name: "anthropic", apiKey: "invented-anthropic-key" });
  });

  it("is no one when Claude is chosen with no key, or the setting is some other word, and the log says which setting", async () => {
    const { fetcher, sent } = network(() => message("{}"));
    vi.stubGlobal("fetch", fetcher);
    for (const [settings, named] of [
      [{ ...claude, ANTHROPIC_API_KEY: "" }, "ANTHROPIC_API_KEY is not set"],
      [{ ...claude, AI_PROVIDER: "claude" }, "AI_PROVIDER must be"],
    ] as const) {
      const lines: string[] = [];
      const answer = await handleAsk(ask(), { env: settings, counter: fresh(), log: (line) => lines.push(line) });
      expect([answer.status, ((await answer.json()) as { error: string }).error]).toEqual([503, "not_set_up"]);
      expect(lines.join()).toContain(named);
      expect(lines.join()).not.toContain("invented-");
    }
    // Not even OpenRouter, whose key is there.
    expect(sent).toHaveLength(0);
  });

  it("sends a question to Anthropic when it is chosen, and to OpenRouter when not", async () => {
    const claudeNet = network(() => message('{"sentences":[{"text":"The export fails.","ids":["F1"]}]}'));
    vi.stubGlobal("fetch", claudeNet.fetcher);
    const lines: string[] = [];
    const answer = await handleAsk(ask(), { env: claude, counter: fresh(), log: (line) => lines.push(line) });
    expect(await answer.json()).toEqual({ sentences: [{ text: "The export fails.", ids: ["F1"] }], dropped: 0 });
    expect(claudeNet.sent.map((s) => s.url)).toEqual([`${ANTHROPIC_URL}/v1/messages`]);
    expect(lines).toEqual([expect.stringMatching(/^ai step=ask prompt=\w+ model=claude-sonnet-5-5 tokens=10\+5=15 .* outcome=ok$/)]);

    const openNet = network(() => Response.json({ choices: [{ message: { content: '{"sentences":[]}' }, finish_reason: "stop" }], usage: { prompt_tokens: 1, completion_tokens: 1 } }));
    vi.stubGlobal("fetch", openNet.fetcher);
    await handleAsk(ask(), { env, counter: fresh(), log: () => {} });
    expect(openNet.sent.map((s) => s.url)).toEqual([OPENROUTER_URL]);
  });
});

const params = claudeParams(CLAUDE_STEPS.group, "Reply with JSON.", "F1: the export fails", groupingSchema);

describe("a request through the SDK", () => {
  it("goes to Anthropic with the key and the step's limits, whatever the environment says", async () => {
    vi.stubEnv("ANTHROPIC_BASE_URL", "https://elsewhere.invalid");
    vi.stubEnv("ANTHROPIC_AUTH_TOKEN", "invented-other-token");
    const { fetcher, sent } = network(() => message('{"themes":[]}'));
    await anthropicSend(anthropicClient("invented-anthropic-key", fetcher))(params);
    expect(sent[0].url).toBe(`${ANTHROPIC_URL}/v1/messages`);
    // This version of the SDK sends the key as a bearer token. The other token in the environment is not sent.
    expect(sent[0].headers.get("authorization")).toBe("Bearer invented-anthropic-key");
    expect([...sent[0].headers.values()].join()).not.toContain("invented-other-token");
    expect(sent[0].body).toEqual(params);
    expect(sent[0].body).toMatchObject({ model: "claude-sonnet-5-5", max_tokens: CLAUDE_STEPS.group.maxTokens });
  });

  it.each([429, 529])("is tried again after a %i", async (status) => {
    const { fetcher, sent } = network(
      () => busy(status),
      () => message('{"themes":[]}'),
    );
    await expect(anthropicSend(anthropicClient("k", fetcher))(params)).resolves.toMatchObject({ stop_reason: "end_turn" });
    expect(sent).toHaveLength(2);
  });

  it("is given up after the third try, in words that hold nothing of the service's", async () => {
    const { fetcher, sent } = network(() => busy(529));
    const error = await anthropicSend(anthropicClient("k", fetcher))(params).catch((e: Error) => e);
    expect(error).toMatchObject({ kind: "capacity" });
    expect((error as Error).message).not.toContain("export");
    expect(sent).toHaveLength(3);
  });

  it("is not tried again when the key is refused", async () => {
    const { fetcher, sent } = network(() => busy(401));
    await expect(anthropicSend(anthropicClient("k", fetcher))(params)).rejects.toMatchObject({ kind: "refused" });
    expect(sent).toHaveLength(1);
  });
});

// The owner's rule (PQ-27): live traffic must never use the Batch API, which keeps what it is sent.
describe("the Batch API", () => {
  it("is used nowhere a visitor's calls can reach: only under lib/day0, which reads the invented calls", () => {
    const files = (readdirSync("src", { recursive: true }) as string[]).filter((file) => /\.tsx?$/.test(file));
    const source = (file: string) => readFileSync(join("src", file), "utf8");
    expect(files.filter((file) => !/^lib[\\/]day0[\\/]/.test(file) && /\.batches\b|lib\/day0\/batch|\.\.?\/(?:day0\/)?batch"/.test(source(file)))).toEqual([]);
    expect(files.length).toBeGreaterThan(50);
  });
});

describe("the scan of the built site", () => {
  it("knows an Anthropic key and the new settings' names", () => {
    // Built from two halves, so that no file in the repository holds something shaped like a key.
    const fake = "sk-ant" + "-" + "a".repeat(24);
    expect(scanFiles([{ path: "a.js", text: `ANTHROPIC_API_KEY=${fake}` }]).map((h) => h.what)).toEqual(["the setting name ANTHROPIC_API_KEY", "the shape of an Anthropic key"]);
  });
});
