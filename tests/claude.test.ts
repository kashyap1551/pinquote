import { describe, expect, it } from "vitest";
import { answerShape, createClaudeClient, createLimiter, type ClaudeParams, type ClaudeReply, type Send } from "@/lib/ai/claude";
import { claudeCostUsd, CLAUDE_LIMITS, MAX_CALLS_AT_ONCE } from "@/lib/ai/models";
import { extractionSchema, groupingSchema } from "@/lib/ai/schemas";
import { askAnswerSchema } from "@/lib/ask/prompt";
import { specAnswerSchema } from "@/lib/spec/prompt";

// Claude as a provider (PQ-27). No network and no AI: what would send a request is a stand-in.

const usage = { input_tokens: 1_000, output_tokens: 200, cache_creation_input_tokens: 0, cache_read_input_tokens: 3_000 };
const reply = (text: string, over: Partial<ClaudeReply> = {}): ClaudeReply => ({ content: [{ type: "thinking" }, { type: "text", text }], stop_reason: "end_turn", usage, ...over });
const GOOD = '{"themes":[{"name":"Exports","finding_ids":["F1"]}]}';

const sending = (...replies: (ClaudeReply | Error)[]) => {
  const sent: ClaudeParams[] = [];
  const send: Send = async (params) => {
    sent.push(params);
    const next = replies[Math.min(sent.length, replies.length) - 1];
    if (next instanceof Error) throw next;
    return next;
  };
  return { send, sent };
};

const request = { step: "spec", promptHash: "abc", system: "Reply with JSON.", user: "F1: the export fails", schema: groupingSchema, maxCompletionTokens: 3000 };
const client = (send: Send, over: Partial<Parameters<typeof createClaudeClient>[0]> = {}) => createClaudeClient({ send, counter: { day: "", calls: 0 }, limit: createLimiter(2), ...over });

describe("a request", () => {
  it("takes its model, effort and token limit from the config, caches the instructions and sets no temperature", async () => {
    const { send, sent } = sending(reply(GOOD));
    const { data } = await client(send).chat(request);
    expect(data.themes[0].name).toBe("Exports");
    expect(sent[0]).toMatchObject({ model: "claude-haiku-5-5", max_tokens: CLAUDE_LIMITS.spec.maxTokens, output_config: { effort: CLAUDE_LIMITS.spec.effort, format: { type: "json_schema" } } });
    expect(sent[0].system).toEqual([{ type: "text", text: request.system, cache_control: { type: "ephemeral" } }]);
    expect(Object.keys(sent[0]).sort()).toEqual(["max_tokens", "messages", "model", "output_config", "system"]);
  });

  it.each(["extract-7", "group", "ask", "other"])("is not made for the step %s, which the table does not give to Claude", async (step) => {
    const { send, sent } = sending(reply(GOOD));
    await expect(client(send).chat({ ...request, step })).rejects.toMatchObject({ kind: "refused" });
    expect(sent).toHaveLength(0);
  });

  it("asks for a shape structured outputs accept, for every step", () => {
    for (const schema of [extractionSchema, groupingSchema, askAnswerSchema, specAnswerSchema]) {
      const text = JSON.stringify(answerShape(schema));
      expect(text).not.toMatch(/\$schema|minLength|maxLength|"default"/);
      const objects = (node: unknown): Record<string, unknown>[] =>
        node && typeof node === "object" ? [...((node as { type?: string }).type === "object" ? [node as Record<string, unknown>] : []), ...Object.values(node).flatMap(objects)] : [];
      const all = objects(answerShape(schema));
      expect(all.length).toBeGreaterThan(0);
      for (const object of all) expect(object.additionalProperties).toBe(false);
    }
  });
});

describe("the log line", () => {
  it("says the step, the instructions' version, the model, the tokens, the price from the table and the time", async () => {
    const lines: string[] = [];
    const { send } = sending(reply(GOOD));
    let now = Date.parse("2026-12-11T10:00:00Z");
    await client(send, { onLog: (line) => lines.push(line), now: () => (now += 1_000) }).chat(request);
    // Haiku: 1,000 × $0.10 + 200 × $0.50 + 3,000 cached × $0.01, for a million.
    expect(lines).toEqual([expect.stringMatching(/^ai step=spec prompt=abc model=claude-haiku-5-5 tokens=4000\+200=4200 seconds=\d+\.\d cost=\$0\.0002 requests=1 outcome=ok$/)]);
    expect(lines[0]).not.toContain("export");
  });

  it("prices a million tokens as the round's table does, and a batch at half", () => {
    const million = { input_tokens: 1_000_000, output_tokens: 1_000_000 };
    expect(claudeCostUsd("claude-haiku-5-5", million)).toBeCloseTo(0.6);
    expect(claudeCostUsd("claude-sonnet-5-5", million)).toBeCloseTo(12);
    expect(claudeCostUsd("claude-sonnet-5-5", million, true)).toBeCloseTo(6);
  });
});

describe("the limits on spending", () => {
  it("sends no prompt of 100,000 tokens or more", async () => {
    const { send, sent } = sending(reply(GOOD));
    await expect(client(send).chat({ ...request, user: "word ".repeat(70_000) })).rejects.toMatchObject({ kind: "refused" });
    expect(sent).toHaveLength(0);
  });

  it("stops at the day's cap, and starts again the next day", async () => {
    const { send, sent } = sending(reply(GOOD));
    let now = Date.parse("2026-12-11T10:00:00Z");
    const capped = client(send, { dailyCalls: 2, now: () => now });
    await capped.chat(request);
    await capped.chat(request);
    await expect(capped.chat(request)).rejects.toMatchObject({ kind: "cap" });
    expect(sent).toHaveLength(2);
    now += 24 * 3_600_000;
    await capped.chat(request);
    expect(sent).toHaveLength(3);
  });

  it("allows nothing when the cap cannot be read", async () => {
    const { send, sent } = sending(reply(GOOD));
    await expect(client(send, { dailyCalls: Number("many") }).chat(request)).rejects.toMatchObject({ kind: "cap" });
    expect(sent).toHaveLength(0);
  });

  it("runs at most two requests at once", async () => {
    let running = 0;
    let most = 0;
    const send: Send = async () => {
      most = Math.max(most, ++running);
      await new Promise((resolve) => setTimeout(resolve, 5));
      running--;
      return reply(GOOD);
    };
    const one = client(send, { limit: createLimiter(MAX_CALLS_AT_ONCE) });
    await Promise.all(Array.from({ length: 7 }, () => one.chat(request)));
    expect(most).toBe(2);
  });
});

describe("an answer that will not do", () => {
  it("is asked for once more, and then given up", async () => {
    const { send, sent } = sending(reply("not json"), reply(GOOD));
    await client(send).chat(request);
    expect(sent[1].messages[0].content).toContain("could not be used");
    const twice = sending(reply('{"themes":[', { stop_reason: "max_tokens" }));
    await expect(client(twice.send).chat(request)).rejects.toMatchObject({ kind: "invalid_answer" });
    expect(twice.sent).toHaveLength(2);
  });

  it("is not asked for again when the model declined", async () => {
    const { send, sent } = sending(reply("", { stop_reason: "refusal" }));
    await expect(client(send).chat(request)).rejects.toMatchObject({ kind: "refused" });
    expect(sent).toHaveLength(1);
  });

  it("says nothing of what was sent when the service fails", async () => {
    const { send } = sending(new Error("bad request: F1: the export fails"));
    const error = await client(send)
      .chat(request)
      .catch((e: Error) => e);
    expect(error).toMatchObject({ kind: "unavailable" });
    expect((error as Error).message).not.toContain("export");
  });
});
