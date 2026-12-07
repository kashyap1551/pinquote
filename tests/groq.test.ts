import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { AiError, createGroqClient, GROQ_URL, type CallLog } from "@/lib/ai/groq";
import { createPacer, parseDuration, RequestTooLargeError, type Clock } from "@/lib/ai/pacer";
import { PROMPT_HASH } from "@/lib/ai/prompts";
import { cleanGrouping, extractionSchema } from "@/lib/ai/schemas";

// No network: fetch is a mock, and the clock only moves when someone sleeps.

function fakeClock(): Clock & { slept: number[] } {
  let now = 0;
  const slept: number[] = [];
  return { slept, now: () => now, sleep: async (ms) => void (slept.push(ms), (now += ms)) };
}

const answer = (content: string, usage = { prompt_tokens: 100, completion_tokens: 20, total_tokens: 120 }) =>
  new Response(JSON.stringify({ choices: [{ message: { content }, finish_reason: "stop" }], usage }), { status: 200 });

const request = { step: "extract:C1", promptHash: "abc123", system: "Reply in JSON.", user: "SECRET WORDS OF A CALL", schema: z.object({ n: z.number() }), maxCompletionTokens: 500 };

function client(replies: Response[], extra: { tokenCap?: number } = {}) {
  const clock = fakeClock();
  const logs: string[] = [];
  const records: CallLog[] = [];
  const fetcher = vi.fn<typeof fetch>(async () => replies.shift()!);
  const groq = createGroqClient({ apiKey: "invented-key", fetcher, clock, onLog: (line, log) => void (logs.push(line), records.push(log)), ...extra });
  return { groq, fetcher, clock, logs, records };
}

describe("the Groq client", () => {
  it("asks for JSON from the one model and checks the answer", async () => {
    const { groq, fetcher } = client([answer('{"n":1}')]);
    expect((await groq.chat(request)).data).toEqual({ n: 1 });
    const [url, init] = fetcher.mock.calls[0];
    expect(url).toBe(GROQ_URL);
    expect(JSON.parse(init!.body as string)).toMatchObject({ model: "openai/gpt-oss-120b", response_format: { type: "json_object" }, max_completion_tokens: 500 });
  });

  it("logs one line per call, with no key and no word of the call", async () => {
    const { groq, logs } = client([answer('{"n":1}')]);
    await groq.chat(request);
    expect(logs).toEqual(["ai step=extract:C1 prompt=abc123 model=openai/gpt-oss-120b tokens=100+20=120 seconds=0.0 cost=$0.0000 requests=1 outcome=ok"]);
  });

  it("tries once more after an answer that is not JSON, and counts both", async () => {
    const { groq, fetcher, logs } = client([answer("not json"), answer('{"n":2}')]);
    expect((await groq.chat(request)).data).toEqual({ n: 2 });
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(JSON.parse(fetcher.mock.calls[1][1]!.body as string).messages[1].content).toContain("could not be used");
    expect(logs[0]).toContain("tokens=200+40=240");
    expect(logs).toHaveLength(1);
    expect(groq.ledger.usage("openai/gpt-oss-120b")).toEqual({ calls: 2, promptTokens: 200, completionTokens: 40 });
  });

  it("gives up after a second answer of the wrong shape", async () => {
    const { groq, logs } = client([answer('{"n":"x"}'), answer('{"n":"x"}')]);
    await expect(groq.chat(request)).rejects.toMatchObject({ kind: "invalid_answer" });
    expect(logs[0]).toContain("outcome=invalid_answer");
  });

  it("never uses an answer that was cut off", async () => {
    const cut = new Response(JSON.stringify({ choices: [{ message: { content: '{"n":1}' }, finish_reason: "length" }] }), { status: 200 });
    const { groq } = client([cut, answer('{"n":3}')]);
    expect((await groq.chat(request)).data).toEqual({ n: 3 });
  });

  it("waits as long as a 429 asks", async () => {
    const busy = new Response("{}", { status: 429, headers: { "retry-after": "7" } });
    const { groq, clock, records } = client([busy, answer('{"n":1}')]);
    await groq.chat(request);
    expect(clock.slept).toEqual([7000]);
    expect(records[0]).toMatchObject({ requests: 2, seconds: 7 });
  });

  it("stops instead of waiting when the day's allowance is used up", async () => {
    const { groq } = client([new Response("{}", { status: 429, headers: { "retry-after": "3600" } })]);
    await expect(groq.chat(request)).rejects.toMatchObject({ kind: "capacity" });
  });

  it("sends nothing that could pass the token cap", async () => {
    const { groq, fetcher } = client([], { tokenCap: 400 });
    await expect(groq.chat(request)).rejects.toMatchObject({ kind: "cap" });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("says that the key was refused without showing it", async () => {
    const { groq } = client([new Response("{}", { status: 401 })]);
    const error = await groq.chat(request).catch((e: AiError) => e);
    expect(error).toMatchObject({ kind: "refused" });
    expect((error as AiError).message).not.toContain("invented-key");
  });
});

describe("the pacer", () => {
  it("holds a request until the minute has room", async () => {
    const clock = fakeClock();
    const pacer = createPacer({ clock, limits: { requestsPerMinute: 30, tokensPerMinute: 1000 } });
    (await pacer.acquire(800)).settle(600);
    await pacer.acquire(400); // 600 + 400 fits
    expect(clock.slept).toEqual([]);
    await pacer.acquire(100);
    expect(clock.slept).toEqual([60_000]);
  });

  it("refuses a request that can never fit, and reads Groq's durations", async () => {
    await expect(createPacer({ clock: fakeClock() }).acquire(9000)).rejects.toThrow(RequestTooLargeError);
    expect(parseDuration("2m59.56s")).toBe(179_560);
    expect(parseDuration("soon")).toBeNull();
  });
});

describe("the answer shapes", () => {
  it("takes the severity away from praise and fills in a missing one with nothing", () => {
    const read = extractionSchema.parse({
      findings: [
        { kind: "praise", summary: "a", quote: "b", lines: [3], severity: "minor" },
        { kind: "pain", summary: "a", quote: "b", lines: ["L4"] },
      ],
    });
    expect(read.findings.map((f) => [f.lines, f.severity])).toEqual([
      [["3"], null],
      [["L4"], null],
    ]);
  });

  it("holds each finding to one theme", () => {
    const grouping = { themes: [{ name: "a", finding_ids: ["F1", "F9"] }, { name: "b", finding_ids: ["F1"] }] };
    expect(cleanGrouping(grouping, ["F1", "F2"])).toEqual({ themes: [{ name: "a", findingIds: ["F1"] }], repeated: ["F1"], unknown: ["F9"], missing: ["F2"] });
  });

  it("has a prompt hash of 12 hex characters", () => {
    expect(PROMPT_HASH).toMatch(/^[0-9a-f]{12}$/);
  });
});
