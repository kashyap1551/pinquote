import { SHARE } from "@/lib/day0/night";
import { TRANSCRIBER, TRANSCRIBERS } from "@/lib/ai/models";
import { recordingsLimit } from "@/lib/day0/nightRecordings";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { z } from "zod";
import { nightFetch, nightLimit, openLedger, savedChat } from "@/lib/day0/night";
import { rotaplumEval } from "@/lib/day0/rotaplumEval";

let folder: string;
beforeEach(() => void (folder = mkdtempSync(join(tmpdir(), "pinquote-night-"))));
afterEach(() => rmSync(folder, { recursive: true, force: true }));

const CLAUDE = "https://api.anthropic.com/v1/messages";
const body = (max_tokens = 1_000) => ({ method: "POST", body: JSON.stringify({ model: "claude-sonnet-5-6", max_tokens, system: [], messages: [{ role: "user", content: "hi" }] }) });
const reply = (usage: object | null, status = 200) => async () => Response.json(usage ? { usage } : {}, { status });

describe("the night's money", () => {
  it("is what the owner set, or nothing", () => {
    expect(nightLimit({ PINQUOTE_NIGHT_USD: " 10 " })).toBe(10);
    for (const value of [undefined, "", "0", "-1", "yes", "Infinity"]) expect(nightLimit({ PINQUOTE_NIGHT_USD: value })).toBeNull();
  });

  it("counts the real cost and keeps it in the ledger", async () => {
    const ledger = openLedger(folder);
    await nightFetch(reply({ input_tokens: 1_000, output_tokens: 100 }), ledger, 1)(CLAUDE, body());
    expect(ledger.spent()).toBeCloseTo(0.003, 9);
    expect(openLedger(folder).spent()).toBeCloseTo(0.003, 9);
  });

  it("is counted by one process at a time, and a killed run has counted what it sent", async () => {
    const ledger = openLedger(folder);
    void nightFetch(() => new Promise(() => {}), ledger, 1)(CLAUDE, body());
    await Promise.resolve();
    expect(JSON.parse(readFileSync(join(folder, "ledger.json"), "utf8")).requests).toMatchObject([{ known: false }]);
    // Process 1 is always there and is not this one.
    writeFileSync(join(folder, "ledger.lock"), "1");
    expect(() => openLedger(folder)).toThrow("another paid run");
    writeFileSync(join(folder, "ledger.lock"), "99999999");
    expect(() => openLedger(folder)).not.toThrow();
  });

  it("refuses the request that could pass 95% of the limit, those on their way counted too", async () => {
    const ledger = openLedger(folder);
    let sent = 0;
    const slow: typeof fetch = async () => {
      sent++;
      await new Promise((resolve) => setTimeout(resolve, 5));
      return Response.json({ usage: { input_tokens: 0, output_tokens: 1_000 } });
    };
    // Each could cost a little over 1 cent; 95% of 2.4 cents has room for two.
    const go = nightFetch(slow, ledger, 0.024);
    const ended = await Promise.allSettled([1, 2, 3].map(() => go(CLAUDE, body())));
    expect(ended.map((e) => e.status)).toEqual(["fulfilled", "fulfilled", "rejected"]);
    expect(sent).toBe(2);
    await expect(go(CLAUDE, body())).rejects.toThrow("95%");
  });

  it("counts the worst when no answer says the cost, and nothing for a refusal", async () => {
    const ledger = openLedger(folder);
    await expect(nightFetch(async () => Promise.reject(new Error("gone")), ledger, 1)(CLAUDE, body())).rejects.toThrow("gone");
    expect(ledger.data.requests[0]).toMatchObject({ known: false });
    expect(ledger.spent()).toBeGreaterThan(0.01);
    const after = ledger.spent();
    await nightFetch(reply(null, 429), ledger, 1)(CLAUDE, body());
    expect(ledger.spent()).toBe(after);
  });

  it("sends nothing to an address or a model it has no price for", async () => {
    const go = nightFetch(reply({}), openLedger(folder), 1);
    await expect(go("https://example.com", body())).rejects.toThrow("not sent");
    await expect(go(CLAUDE, { body: JSON.stringify({ model: "other", max_tokens: 1, messages: [] }) })).rejects.toThrow("not sent");
  });

  it("does not ask again for an answer it has, except in another run", async () => {
    let asked = 0;
    const chat = async () => ({ data: { n: ++asked }, log: { requests: 1 } }) as never;
    const request = { step: "moments-1", promptHash: "x", system: "s", user: "u", schema: z.object({ n: z.number() }), maxCompletionTokens: 1 };
    expect((await savedChat(chat, "run 1", folder)(request)).data).toEqual({ n: 1 });
    expect((await savedChat(chat, "run 1", folder)(request)).data).toEqual({ n: 1 });
    expect((await savedChat(chat, "run 2", folder)(request)).data).toEqual({ n: 2 });
  });

  it("sends nothing without the owner's amount, and reads no settings file", async () => {
    const said: string[] = [];
    const code = await rotaplumEval({ args: ["--rotaplum", "--round-1"], env: {}, loadSettings: () => { throw new Error("read"); }, say: (line) => said.push(line), keep: () => {} });
    expect([code, said.at(-1)]).toEqual([1, expect.stringContaining("Nothing was sent")]);
    expect(await rotaplumEval({ args: ["--rotaplum"], env: {}, loadSettings: () => {}, say: () => {}, keep: () => {} })).toBe(1);
  });
});

describe("the recordings test", () => {
  it("may cost 50 cents in all its runs together, and never passes the night's limit", () => {
    const other = { model: "claude-haiku-5-5", usd: 0.6 };
    const heard = { model: TRANSCRIBERS[TRANSCRIBER].model, usd: 0.4 };
    expect(recordingsLimit(10, [other]) * SHARE).toBeCloseTo(1.1);
    expect(recordingsLimit(10, [other, heard]) * SHARE).toBeCloseTo(1.1);
    expect(recordingsLimit(10, [other, heard, heard]) * SHARE).toBeCloseTo(1.4);
    expect(recordingsLimit(1, [other])).toBe(1);
  });
});
