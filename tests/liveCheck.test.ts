import { describe, expect, it } from "vitest";
import { createOpenRouterClient, OPENROUTER_URL } from "@/lib/ai/openrouter";
import type { Clock } from "@/lib/ai/pacer";
import { ASK_SYSTEM, MAX_ASK_TOKENS } from "@/lib/ask/prompt";
import { readFixtures, readSetB } from "@/lib/day0/key";
import { costCeiling, DEFAULT_MAX_USD, keepsNothing, liveCheck, providerSent, TOKEN_CAP, type LiveCheck } from "@/lib/day0/liveCheck";
import { plan, prepare, runDay0 } from "@/lib/day0/pipeline";
import { liveSummary, readLive, type Provider } from "@/lib/live/pipeline";
import { dryAnswers } from "./fixtures/dryRun";
import { fakeProvider } from "./fixtures/live";

// The live check, with no network: its dry run, its three refusals, and a "real" run whose fetch is answered here. The key is invented.

const KEY = "invented-openrouter-key";
const calls = [...readFixtures().calls, ...readSetB().calls];

function check(args: string[], options: { env?: Record<string, string>; answers?: Record<string, unknown>; client?: LiveCheck["client"]; status?: number } = {}) {
  const said: string[] = [];
  const saved: Record<string, string> = {};
  const published: string[] = [];
  const sent: { url: string; authorization: string; body: { provider?: unknown; messages: { content: string }[] } }[] = [];
  let loaded = 0;
  const answers = options.answers ?? dryAnswers();
  const env: Record<string, string> = { ...options.env };

  const fetcher: typeof fetch = async (url, init) => {
    const body = JSON.parse(String(init!.body)) as (typeof sent)[number]["body"];
    sent.push({ url: String(url), authorization: new Headers(init!.headers).get("authorization")!, body });
    if (options.status) return Response.json({ error: { message: "No." } }, { status: options.status });
    const [system, user] = body.messages.map((m) => m.content);
    const step = system === ASK_SYSTEM ? "ask" : system.startsWith("You group") ? "group" : `extract-${calls.find((c) => user.includes(`[customer] ${c.customer}:`))!.id}`;
    return Response.json({ choices: [{ message: { content: JSON.stringify(answers[step]) }, finish_reason: "stop" }], usage: { prompt_tokens: 1000, completion_tokens: 200, total_tokens: 1200, cost: 0.001 } });
  };
  let now = 0;
  const clock: Clock = { now: () => now, sleep: async (ms) => void (now += ms) };

  const code = liveCheck({
    args,
    env,
    loadSettings: () => {
      loaded++;
      env.OPENROUTER_API_KEY = KEY;
    },
    fake: () => fakeProvider(answers).provider,
    say: (line) => said.push(line),
    save: (file, text) => void (saved[file] = (saved[file] ?? "") + text),
    folder: "a-folder",
    publish: (text) => published.push(text),
    client: options.client,
    fetcher,
    clock,
  });
  return code.then((exit) => ({ exit, said: said.join("\n"), saved, published, sent, loaded }));
}

const GO = { PINQUOTE_LIVE_GO: "yes" };

describe("the dry run", () => {
  it("passes on made-up answers, says so, reads no settings and sends nothing", async () => {
    const run = await check(["--dry"], { env: GO });
    expect(run.said).toContain("Live check: PASS");
    expect(run.exit).toBe(0);
    expect(run).toMatchObject({ loaded: 0, sent: [], published: [] });
    expect(run.saved["results.md"]).toContain("every answer below is made up");
    // Every step has its line, and the table its total.
    expect(run.saved["calls.log"].trim().split("\n")).toHaveLength(18);
    expect(run.saved["results.md"]).toMatch(/^\| total \| 18 \|/m);
    expect(run.saved["results.md"]).toContain("| Grouping agreement with the key's themes | at least 75% | 100%");
  });

  it("is never published, and a wrong argument or cap does nothing", async () => {
    for (const args of [["--dry", "--publish"], ["--dry", "--go"], ["--dry", "--max-usd="], ["--dry", "--max-usd=lots"], ["--dry", "--max-usd=-1"]]) {
      const run = await check(args);
      expect(run.exit, args.join(" ")).toBe(1);
      expect(run).toMatchObject({ loaded: 0, sent: [], published: [], saved: {} });
    }
  });
});

describe("what stops a real run before any call", () => {
  const stopped = (run: Awaited<ReturnType<typeof check>>) => {
    expect(run.exit).toBe(1);
    expect(run).toMatchObject({ loaded: 0, sent: [], published: [], saved: {} });
    return run.said;
  };

  it("no PINQUOTE_LIVE_GO, or any other word than yes", async () => {
    expect(stopped(await check([]))).toContain("A real run needs PINQUOTE_LIVE_GO=yes");
    expect(stopped(await check(["--publish"], { env: { PINQUOTE_LIVE_GO: "true" } }))).toContain("Nothing was sent.");
  });

  it("CI, even with the go", async () => {
    expect(stopped(await check([], { env: { ...GO, CI: "true" } }))).toContain("never runs in CI");
  });

  it("a request without zdr true, or without data_collection deny", async () => {
    for (const drop of ["zdr", "data_collection"]) {
      // The client as it would be if the option were gone: what it puts on the wire has it taken out.
      const client: typeof createOpenRouterClient = (options) =>
        createOpenRouterClient({
          ...options,
          fetcher: (url, init) => {
            const body = JSON.parse(String(init!.body)) as { provider: Record<string, unknown> };
            delete body.provider[drop];
            return options.fetcher!(url, { ...init, body: JSON.stringify(body) });
          },
        });
      expect(stopped(await check([], { env: GO, client })), drop).toContain("Stopped before any call: a request would not ask for zero data retention");
    }
    expect(keepsNothing(await providerSent())).toBe(true);
    for (const provider of [undefined, {}, { zdr: "true", data_collection: "deny" }, { zdr: false, data_collection: "deny" }, { zdr: true, data_collection: "allow" }]) expect(keepsNothing(provider)).toBe(false);
  });

  it("an estimate above the cap", async () => {
    expect(stopped(await check(["--max-usd=0.01"], { env: GO }))).toMatch(/Stopped before any call: the estimated cost, at most \$0\.\d\d, is above the cap of \$0\.01\./);
  });

  it("a plan that fits the default cap and the token cap", () => {
    const planned = plan([...prepare(readFixtures().calls), ...prepare(readSetB().calls)]);
    expect(planned.maxTokens + 2_500 + MAX_ASK_TOKENS).toBeLessThan(TOKEN_CAP);
    expect(costCeiling(planned.inputTokens)).toBeLessThan(DEFAULT_MAX_USD);
    // Worked by hand: 40,000 input tokens at $1 a million, and the other 60,000 of 100,000 at $2.
    expect(costCeiling(40_000, 100_000)).toBeCloseTo(0.16, 10);
  });
});

describe("a real run, answered here", () => {
  it("sends 18 requests that keep nothing, adds up what they cost, and publishes only when asked", async () => {
    const run = await check(["--publish"], { env: GO });
    expect(run.said).toContain("Live check: PASS");
    expect(run.exit).toBe(0);
    expect(run.loaded).toBe(1);
    expect(run.sent).toHaveLength(18);
    for (const request of run.sent) {
      expect(request.url).toBe(OPENROUTER_URL);
      expect(request.authorization).toBe(`Bearer ${KEY}`);
      expect(request.body.provider).toEqual({ data_collection: "deny", zdr: true });
    }
    expect(run.published).toEqual([run.saved["results.md"]]);
    expect(run.published[0]).toMatch(/^\| total \| 18 \| 18000 \| 3600 \| [\d.]+ \| \$0\.0180 \| \|$/m);
    expect(run.saved["answers.jsonl"].trim().split("\n")).toHaveLength(18);
    expect(JSON.stringify([run.said, run.saved, run.published])).not.toContain(KEY);
    expect((await check([], { env: GO })).published).toEqual([]);
  });

  it("sends each summary to be grouped as live mode would: through the pronoun gate and redaction", async () => {
    const answers = dryAnswers();
    (answers["extract-C1"] as { findings: { summary: string }[] }).findings[0].summary = "He wants his reply at sam@example.com.";
    const run = await check([], { env: GO, answers });
    const grouping = run.sent.find((request) => request.body.messages[0].content.startsWith("You group"))!.body.messages[1].content;
    expect(grouping).toContain(liveSummary("He wants his reply at sam@example.com."));
    expect(grouping).not.toContain("sam@example.com");
  });

  it("fails when a finding comes from the interviewer's words", async () => {
    const answers = dryAnswers();
    const { transcript } = prepare(readFixtures().calls)[0];
    const asked = transcript.lines.find((l) => l.role === "interviewer" && l.text.length > 40)!;
    (answers["extract-C1"] as { findings: object[] }).findings.push({ kind: "pain", severity: "major", summary: "x", quote: asked.text, lines: [asked.id] });
    const run = await check([], { env: GO, answers });
    expect(run.exit).toBe(1);
    expect(run.said).toMatch(/\| Interviewer or trap lines taken as findings \| 0 \| 1 \(0 shown\) FAIL/);
  });

  it("fails when no sentence of the answer holds", async () => {
    const run = await check([], { env: GO, answers: { ...dryAnswers(), ask: { sentences: [{ text: "Most customers see it.", ids: ["F1"] }] } } });
    expect(run.exit).toBe(1);
    expect(run.said).toContain("**Ask: FAIL.** Sentences that stand on their quotes: 0. Left out by the gate: 1.");
  });

  it("fails, scores nothing and still shows the figures when the key is refused", async () => {
    const run = await check([], { env: GO, status: 401 });
    expect(run.exit).toBe(1);
    expect(run.sent).toHaveLength(1);
    expect(run.said).toContain("## Not finished, so not scored");
    expect(run.said).toContain("OpenRouter refused the key");
    expect(run.said).toContain("| extract-C1 | 1 |");
    expect(run.said).not.toContain(KEY);
  });
});

describe("the check reads the calls as live mode does", () => {
  it("sends the same requests, the grouping's summaries as live mode has changed them", async () => {
    const prepared = prepare(readFixtures().calls);
    const answers = dryAnswers();
    // Live mode names its steps by the call's place. A summary that both gates change shows that they ran before the grouping.
    prepared.forEach((call, i) => (answers[`extract-${i + 1}`] = answers[`extract-${call.id}`]));
    (answers["extract-C1"] as { findings: { summary: string }[] }).findings[0].summary = "He wants his reply at sam@example.com.";

    const asked = async (read: (provider: Provider) => Promise<unknown>) => {
      const requests: string[] = [];
      const fake = fakeProvider(answers).provider;
      await read({ chat: (request) => (requests.push(JSON.stringify([request.system, request.user, request.maxCompletionTokens, request.promptHash])), fake.chat(request)) });
      return requests.sort();
    };
    const checked = await asked((provider) => runDay0({ prepared, apart: [], chat: provider.chat, store: { load: () => null, save: () => {} }, groupSummary: liveSummary }));
    const live = await asked((provider) => readLive(prepared.map((p) => p.transcript), provider));
    expect(checked).toHaveLength(13);
    expect(checked).toEqual(live);
    expect(checked.join()).toContain("[email removed]");
    expect(checked.join()).not.toContain("sam@example.com");
  });
});
