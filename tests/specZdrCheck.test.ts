import { describe, expect, it } from "vitest";
import { ANTHROPIC_URL } from "@/lib/ai/anthropic";
import { SPEC_ZDR_MODEL } from "@/lib/ai/models";
import { OPENROUTER_URL } from "@/lib/ai/openrouter";
import { SPEC_ZDR_MAX_CALLS, SPEC_ZDR_MAX_USD, specZdrCheck, type SpecZdrCheck } from "@/lib/day0/specZdrCheck";
import { standIn } from "./fixtures/smokeStandIn";

// PQ-43: the owner's check of the spec step with SPEC_ZDR on, here against a stand-in for the network: no call leaves this computer.

function run(over: Partial<SpecZdrCheck> = {}) {
  const said: string[] = [];
  const sent: { url: string; body: Record<string, unknown> }[] = [];
  let loaded = false;
  const send: typeof fetch = (input, init) => {
    sent.push({ url: String(input), body: JSON.parse(String(init?.body)) as Record<string, unknown> });
    return standIn(input, init);
  };
  const code = specZdrCheck({ dry: true, env: {}, loadSettings: () => void (loaded = true), say: (line) => said.push(line), send, ...over });
  return { code, said, sent, loaded: () => loaded };
}

describe("the check of the spec step with zero data retention", () => {
  it("drafts one spec through OpenRouter only, with Claude Haiku 5.5 and the zero-retention options, and passes", async () => {
    const { code, said, sent, loaded } = run();
    expect(await code, said.join("\n")).toBe(0);
    expect(sent.length).toBeGreaterThanOrEqual(1);
    expect(sent.length).toBeLessThanOrEqual(SPEC_ZDR_MAX_CALLS);
    for (const { url, body } of sent) {
      expect(url).toBe(OPENROUTER_URL);
      expect(body.model).toBe(SPEC_ZDR_MODEL);
      expect(body.provider).toEqual({ data_collection: "deny", zdr: true });
    }
    expect(said.at(-1)).toBe("Spec ZDR check: PASS");
    expect(said.join("\n")).toMatch(/PASS +the draft went to OpenRouter only/);
    expect(loaded()).toBe(false);
  });

  it("prints its plan, its limits and the live command before anything", async () => {
    const { said } = run();
    const text = said.join("\n");
    expect(text).toContain(`at most ${SPEC_ZDR_MAX_CALLS} requests and $${SPEC_ZDR_MAX_USD.toFixed(2)}`);
    expect(text).toContain("PINQUOTE_LIVE_GO=yes npm run eval -- --spec-zdr");
    expect(SPEC_ZDR_MAX_USD).toBeLessThanOrEqual(0.05);
    expect(SPEC_ZDR_MAX_CALLS).toBeLessThanOrEqual(6);
    await run().code;
  });

  it.each([{}, { PINQUOTE_LIVE_GO: "yes", CI: "true" }])("sends nothing and reads no settings file for a real run without the go (%o)", async (env) => {
    const { code, sent, loaded } = run({ dry: false, env: env as Record<string, string> });
    expect([await code, sent.length, loaded()]).toEqual([1, 0, false]);
  });

  it("with the go, asks for the OpenRouter key before anything is sent, and needs no Anthropic key", async () => {
    const { code, sent } = run({ dry: false, env: { PINQUOTE_LIVE_GO: "yes" } });
    await expect(code).rejects.toThrow("OPENROUTER_API_KEY is not set");
    expect(sent).toHaveLength(0);
  });

  it("refuses a request to Anthropic or anywhere else, so that nothing can go there by a slip", async () => {
    const { code, said } = run({
      send: async (input, init) => {
        // A stand-in that, wrongly, answers as if the spec step had gone to Anthropic: the guard never lets such a request leave.
        expect(String(input)).not.toBe(`${ANTHROPIC_URL}/v1/messages`);
        return standIn(input, init);
      },
    });
    expect(await code, said.join("\n")).toBe(0);
  });

  it("fails when the draft has no claims, and says so", async () => {
    const { code, said } = run({ send: async () => Response.json({ choices: [{ message: { content: JSON.stringify({ problem: [], stories: [], metric: [], risks: [], questions: [] }) }, finish_reason: "stop" }], usage: { prompt_tokens: 0, completion_tokens: 0 } }) });
    expect(await code).toBe(1);
    expect(said.join("\n")).toMatch(/FAIL +spec drafted/);
    expect(said.at(-1)).toBe("Spec ZDR check: FAIL");
  });

  it("tells which provider OpenRouter says answered, when it says", async () => {
    const { code, said } = run({ send: async (input, init) => Response.json({ ...((await (await standIn(input, init)).json()) as object), provider: "Amazon Bedrock" }) });
    expect(await code).toBe(0);
    expect(said.join("\n")).toContain("answered by Amazon Bedrock");
  });
});
