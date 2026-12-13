import type Anthropic from "@anthropic-ai/sdk";
import { createHash } from "node:crypto";
import type { Batch, BatchResult } from "./rematch";

// Message Batches (PQ-27), for the rematch on the invented calls only. Half the price, and the results can wait.
// Never for a visitor's calls: Message Batches keeps what it is sent (https://platform.claude.com/docs/en/build-with-claude/batch-processing).
// tests/anthropic.test.ts fails if anything outside this folder uses it.

/** The ids of batches already sent, by what was in them. */
export type SentBatches = { load: (name: string) => string | null; save: (name: string, id: string) => void };

const EVERY_MS = 30_000;

/** Sends the requests as one batch and waits for it. A run that stops while waiting finds the same batch again, and pays for it once. */
export function anthropicBatch(
  client: Anthropic,
  sent: SentBatches,
  say: (message: string) => void,
  wait: (ms: number) => Promise<unknown> = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
): Batch {
  return async (requests) => {
    const name = createHash("sha256").update(JSON.stringify(requests)).digest("hex").slice(0, 16);
    let id = sent.load(name);
    if (id) say(`batch ${id} was sent in an earlier run: not sent again`);
    else {
      ({ id } = await client.messages.batches.create({ requests: requests.map((r) => ({ custom_id: r.id, params: r.params })) }));
      sent.save(name, id);
      say(`batch ${id} sent`);
    }
    for (let minutes = 0; (await client.messages.batches.retrieve(id)).processing_status !== "ended"; minutes += EVERY_MS / 60_000) {
      say(`waiting for the batch, ${Math.floor(minutes)} minutes so far (most finish within an hour; you can stop and run this again)`);
      await wait(EVERY_MS);
    }
    const results = new Map<string, BatchResult>();
    for await (const { custom_id, result } of await client.messages.batches.results(id)) {
      if (result.type === "succeeded") results.set(custom_id, { reply: result.message });
      // Only the invented calls were sent, so the service's own words can be shown.
      else results.set(custom_id, { failed: result.type === "errored" ? `errored: ${result.error.error.message.slice(0, 200)}` : result.type });
    }
    if (![...results.values()].some((result) => "reply" in result)) {
      // Nothing came of it and nothing was charged: it is forgotten, so that the next run sends it afresh.
      sent.save(name, "");
      const [first] = [...results.values()];
      throw new Error(`The batch ${id} gave no answer at all (${first && "failed" in first ? first.failed : "no results"}). Nothing was charged for it.`);
    }
    return results;
  };
}
