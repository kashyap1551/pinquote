import { describe, expect, it } from "vitest";
import { anthropicClient, ANTHROPIC_URL } from "@/lib/ai/anthropic";
import { claudeParams } from "@/lib/ai/claude";
import { CLAUDE_LIMITS } from "@/lib/ai/models";
import { groupingSchema } from "@/lib/ai/schemas";
import { anthropicBatch } from "@/lib/day0/batch";

// Message Batches for the rematch (PQ-27), through Anthropic's real SDK with a stand-in for the network.

const requests = ["haiku_a", "haiku_b"].map((id) => ({ id, params: claudeParams({ model: "claude-sonnet-5-5", ...CLAUDE_LIMITS.group }, "Reply with JSON.", id, groupingSchema) }));
const message = { id: "msg_1", type: "message", role: "assistant", model: "claude-sonnet-5-5", content: [{ type: "text", text: "{}" }], stop_reason: "end_turn", usage: { input_tokens: 1, output_tokens: 1 } };
const succeeded = (id: string) => ({ custom_id: id, result: { type: "succeeded", message } });
const errored = (id: string) => ({ custom_id: id, result: { type: "errored", error: { type: "error", error: { type: "invalid_request_error", message: "bad schema" } } } });

/** A stand-in for Anthropic: a batch is under way the first time it is asked about, and has ended after that. */
function service(results: object[]) {
  const sent: string[] = [];
  let looks = 0;
  const batch = (status: string) =>
    Response.json({ id: "msgbatch_1", type: "message_batch", processing_status: status, results_url: status === "ended" ? `${ANTHROPIC_URL}/v1/messages/batches/msgbatch_1/results` : null });
  const fetcher = (async (input: RequestInfo | URL, init?: RequestInit) => {
    if (init?.method?.toUpperCase() === "POST") {
      sent.push(String(init.body));
      return batch("in_progress");
    }
    if (new URL(String(input)).pathname.endsWith("/results")) return new Response(results.map((r) => JSON.stringify(r)).join("\n"), { headers: { "content-type": "application/x-jsonl" } });
    return batch(++looks > 1 ? "ended" : "in_progress");
  }) as typeof fetch;
  return { client: anthropicClient("invented-key", fetcher), sent };
}

const memory = () => {
  const held = new Map<string, string>();
  return { load: (name: string) => held.get(name) || null, save: (name: string, id: string) => void held.set(name, id) };
};
const noWait = async () => {};

describe("a batch", () => {
  it("is sent, waited for, and read back by each request's name", async () => {
    const { client, sent } = service([succeeded("haiku_b"), errored("haiku_a")]);
    const results = await anthropicBatch(client, memory(), () => {}, noWait)(requests);
    expect(results.get("haiku_b")).toMatchObject({ reply: { stop_reason: "end_turn" } });
    expect(results.get("haiku_a")).toEqual({ failed: "errored: bad schema" });
    expect(sent).toHaveLength(1);
    expect(JSON.parse(sent[0]).requests.map((r: { custom_id: string }) => r.custom_id)).toEqual(["haiku_a", "haiku_b"]);
  });

  it("is not sent a second time by a second run", async () => {
    const { client, sent } = service([succeeded("haiku_a")]);
    const run = anthropicBatch(client, memory(), () => {}, noWait);
    await run(requests);
    await run(requests);
    expect(sent).toHaveLength(1);
  });

  it("is forgotten when nothing came of it, so that the next run sends it again", async () => {
    const { client, sent } = service([errored("haiku_a"), errored("haiku_b")]);
    const run = anthropicBatch(client, memory(), () => {}, noWait);
    await expect(run(requests)).rejects.toThrow("gave no answer at all (errored: bad schema)");
    await expect(run(requests)).rejects.toThrow();
    expect(sent).toHaveLength(2);
  });
});
