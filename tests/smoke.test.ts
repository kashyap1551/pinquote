import { describe, expect, it } from "vitest";
import { ANTHROPIC_URL } from "@/lib/ai/anthropic";
import { OPENROUTER_URL } from "@/lib/ai/openrouter";
import { guard, SMOKE_MAX_CALLS, smoke, type Smoke } from "@/lib/day0/smoke";
import { standIn } from "./fixtures/smokeStandIn";

// PQ-28's smoke test of the live path, with a stand-in for the network: no call leaves this computer.

function run(over: Partial<Smoke> = {}) {
  const said: string[] = [];
  const sent: string[] = [];
  let loaded = false;
  const send: typeof fetch = (input, init) => {
    sent.push(String(input));
    return standIn(input, init);
  };
  const code = smoke({ dry: true, env: {}, loadSettings: () => void (loaded = true), say: (line) => said.push(line), send, ...over });
  return { code, said, sent, loaded: () => loaded };
}

describe("the smoke test", () => {
  it("walks all three routes in four requests, and only the spec goes to Anthropic", async () => {
    const { code, said, sent, loaded } = run();
    expect(await code, said.join("\n")).toBe(0);
    expect(sent).toEqual([OPENROUTER_URL, OPENROUTER_URL, `${ANTHROPIC_URL}/v1/messages`, OPENROUTER_URL]);
    expect(said.at(-1)).toBe("Smoke test: PASS");
    expect(loaded()).toBe(false);
  });

  it.each([{}, { PINQUOTE_LIVE_GO: "yes", CI: "true" }])("sends nothing and reads no settings file for a real run without the go (%o)", async (env) => {
    const { code, sent, loaded } = run({ dry: false, env: env as Record<string, string> });
    expect([await code, sent.length, loaded()]).toEqual([1, 0, false]);
  });

  it("with the go, asks for both keys before anything is sent", async () => {
    const { code, sent } = run({ dry: false, env: { PINQUOTE_LIVE_GO: "yes", OPENROUTER_API_KEY: "invented" } });
    await expect(code).rejects.toThrow("ANTHROPIC_API_KEY is not set");
    expect(sent).toHaveLength(0);
  });
});

describe("its limits, where a request leaves", () => {
  const request = (url: string, max_tokens = 100) => [url, { method: "POST", body: JSON.stringify({ model: "claude-haiku-5-5", max_tokens, messages: [{ content: "x" }] }) }] as const;
  const passed: typeof fetch = async () => new Response("{}");

  it("let no sixth request out", async () => {
    const { fetcher, sent } = guard(passed, () => {});
    for (let i = 0; i < SMOKE_MAX_CALLS; i++) await fetcher(...request(OPENROUTER_URL));
    await expect(fetcher(...request(OPENROUTER_URL))).rejects.toThrow("limit of 5");
    expect(sent).toHaveLength(SMOKE_MAX_CALLS);
  });

  it("let nothing out to a batch or any other address, or that could pass the money", async () => {
    const { fetcher, sent } = guard(passed, () => {});
    await expect(fetcher(...request(`${ANTHROPIC_URL}/v1/messages/batches`))).rejects.toThrow("address");
    await expect(fetcher(...request(OPENROUTER_URL, 60_000))).rejects.toThrow("$0.10");
    expect(sent).toHaveLength(0);
  });
});
