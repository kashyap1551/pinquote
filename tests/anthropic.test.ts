import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { anthropicClient, anthropicSend, ANTHROPIC_URL } from "@/lib/ai/anthropic";
import { claudeParams } from "@/lib/ai/claude";
import { CLAUDE_LIMITS } from "@/lib/ai/models";
import { groupingSchema } from "@/lib/ai/schemas";
import { scanFiles } from "@/lib/build/scan";

// Claude connected (PQ-27), through Anthropic's real SDK with a stand-in for the network: nothing leaves this computer.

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
  vi.unstubAllEnvs();
});

const params = claudeParams({ model: "claude-haiku-5-5", ...CLAUDE_LIMITS.spec }, "Reply with JSON.", "F1: the export fails", groupingSchema);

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
    expect(sent[0].body).toMatchObject({ model: "claude-haiku-5-5", max_tokens: CLAUDE_LIMITS.spec.maxTokens });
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
