import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FOLLOWUP, REPORT } from "@/app/wording";
import saved from "@/demo/rotaplum.json";
import savedLines from "@/demo/rotaplum-lines.json";
import { MOMENTS_SYSTEM, PROBLEMS_SYSTEM } from "@/lib/ai/businessPrompts";
import type { ChatRequest } from "@/lib/ai/groq";
import { holds } from "@/lib/business/analyse";
import { markFor } from "@/lib/business/followup";
import { guideOf } from "@/lib/business/guide";
import { handleGroup, handleRead } from "@/lib/business/handler";
import { MAX_DESCRIPTION } from "@/lib/business/limits";
import { COLLEAGUE, fold, teamOf } from "@/lib/business/team";
import { CODE_HEADER } from "@/lib/live/limits";
import type { Counter, Deps } from "@/lib/live/handler";
import type { Line } from "@/lib/transcript/parse";
import { modelOf, needsOf, NO_WORK, parseWork, readBody, studyOf, twoQuotes, waitingOf, withDescription, withEntries, type Study, type Work } from "@/live/business";
import { addFiles } from "@/live/files";
import { NO_NOTES } from "@/live/notes";
import { factsOf, headline, plain, problemTarget, reportMarkdown } from "@/live/reportText";
import { runWork, type Progress } from "@/live/run";

// The business report from files to page, with a made-up AI (PQ-60). Every person and company is invented.

const DESCRIPTION = "We sell bread ovens.\nSetup takes three days.\nOur team: Sales: Ana Silva, Bo Li. Customer service: Cem Kaya";
const call = (us: string, them: string, said = "It took ten days, ana.") =>
  `${us}: Hello, you would be live tomorrow.\n${them}: Fine.\n${us}: Good.\n${them}: ${said}\n`.concat(`${us}: Right.\n${them}: Yes, write to dana@example.com.\n`.repeat(4));
const file = (name: string, text: string) => new File([text], name);

async function workWith(files: File[], description = DESCRIPTION): Promise<Work> {
  const base = withDescription(NO_WORK, description);
  const { entries } = await addFiles([], files, teamOf(description));
  return withEntries(base, () => entries);
}
const three = () => workWith([file("2026-03-01 sales Dana Foods lost.txt", call("Ana Silva", "Dana")), file("2026-03-02 sales Rio Hotel won.txt", call("Bo Li", "Rio")), file("2026-03-03 sales Kite Cafe lost.txt", call("Bo Li", "Kit"))]);

const CODE = "invented-code-0123456789";
const env = { LIVE_MODE: "on", ACCESS_CODE: CODE, ANTHROPIC_API_KEY: "invented-key" };
const post = (body: string, code = CODE) => new Request("http://localhost/api", { method: "POST", headers: { [CODE_HEADER]: code }, body });
const MOMENTS = {
  moments: [
    { kind: "problem", who: "customer", quote: "It took ten days, ana.", lines: ["L4"], summary: "She waited ten days.", severity: "high" },
    { kind: "promise", who: "us", quote: "you would be live tomorrow", lines: ["L1"], summary: "Ana Silva promised one day.", severity: "medium" },
    { kind: "problem", who: "customer", quote: "We never said this", lines: ["L4"], summary: "Invented.", severity: "high" },
  ],
};

/** A made-up AI behind the real server code. */
function server(over: Partial<Deps> = {}, fail: (step: string, n: number) => boolean = () => false) {
  const asked: ChatRequest<unknown>[] = [];
  const logs: string[] = [];
  const deps: Deps = {
    env,
    counter: { day: "", runs: 0 } as Counter,
    log: (line) => void logs.push(line),
    provider: () => ({
      chat: (async (request: ChatRequest<unknown>) => {
        asked.push(request);
        if (fail(request.step, asked.length)) throw new Error("the secret words of a call");
        const ids = [...request.user.matchAll(/"id":"(M\d+)"/g)].map((m) => m[1]);
        const data = request.step === "problems" ? { problems: [{ title: "Setup takes longer than Ana says", fix: "promise", moment_ids: ids, question: "How long does setup take?", fact: "Setup takes three days." }] } : MOMENTS;
        return { data: request.schema.parse(data), log: {} };
      }) as never,
    }),
    ...over,
  };
  const send = async (path: string, body: string, code: string) => {
    const response = await (path.endsWith("group") ? handleGroup : handleRead)(post(body, code), deps);
    const answer = (await response.json()) as { message: string };
    return response.ok ? { answer } : { status: response.status, message: answer.message };
  };
  return { asked, logs, deps, send };
}

async function run(work: Work, { send, code = CODE, without = false }: { send: ReturnType<typeof server>["send"]; code?: string; without?: boolean }) {
  let now = work;
  const said: Progress[] = [];
  const ended = await runWork({ read: () => now, change: (change) => ((now = change(now)), true), code, say: (p) => said.push(p), signal: new AbortController().signal, send: send as never }, without);
  return { work: now, ended, said };
}

describe("files", () => {
  it("say what is wrong with one, and the others go on", async () => {
    const work = await workWith([
      file("a sales Dana Foods lost.txt", call("Ana Silva", "Dana")),
      file("empty.txt", ""),
      new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16])], "photo.txt"),
      file("big.txt", "Ana Silva: words\n".repeat(330_000)),
      file("again.txt", call("Ana Silva", "Dana")),
      { name: "gone.txt", size: 3, arrayBuffer: () => Promise.reject(new Error("moved")) } as File,
      file("notes.txt", "just some notes"),
      file("nobody.txt", call("Zed", "Rio", "Hm.")),
      file("nameless.txt", call("Bo", "Speaker 2", "Ok.")),
    ]);
    expect(work.entries.map(needsOf)).toEqual([null, "empty", "not_text", "too_big", "twice", "unreadable", "no_speakers", "no_side", "check"]);
    expect(waitingOf(work)).toHaveLength(1);
  });

  it("are at most 60, and 60 at once are read", async () => {
    const files = Array.from({ length: 65 }, (_, i) => file(`${i}.txt`, call("Ana Silva", "Dana", `It took ${i} days.`)));
    const { entries, leftOut } = await addFiles([], files, teamOf(DESCRIPTION));
    expect([entries.length, leftOut, entries.filter((e) => e.bad).length]).toEqual([60, 5, 0]);
  });

  it("are matched again when the team changes, except where the person chose", async () => {
    const work = await workWith([file("a.txt", call("Ana Silva", "Dana"))], "We sell bread.");
    expect(needsOf(work.entries[0])).toBe("no_side");
    expect(needsOf(withDescription(work, DESCRIPTION).entries[0])).toBeNull();
  });
});

describe("what is sent", () => {
  it("holds no name of the team, no customer, no date, no file name and no address", async () => {
    const work = await three();
    const body = readBody(work, work.entries[0]);
    for (const kept of ["Silva", "Bo Li", "Cem", "Dana", "2026", "lost.txt", "dana@example.com"]) expect(body, kept).not.toContain(kept);
    expect(JSON.parse(body)).toMatchObject({ business: "We sell bread ovens.\nSetup takes three days.", conversation: { type: "sales", result: "lost" } });
  });
});

describe("the server", () => {
  it("lets nobody in without the switch, the code and a sound body", async () => {
    const work = await three();
    const body = readBody(work, work.entries[0]);
    const { deps, asked } = server();
    const status = async (request: Request, over: Partial<Deps> = {}) => (await handleRead(request, { ...deps, ...over })).status;
    expect(await status(post(body), { env: { ...env, LIVE_MODE: "" } })).toBe(503);
    expect(await status(post(body), { env: { ...env, ANTHROPIC_API_KEY: "" } })).toBe(503);
    expect(await status(post(body, "wrong"))).toBe(401);
    expect(await status(post("{}"))).toBe(400);
    expect(await status(post("x".repeat(1_000_001)))).toBe(413);
    const changed = (change: (value: { business: string; conversation: { id: string; lines: { role: string; text: string }[] } }) => void) => {
      const value = JSON.parse(body);
      change(value);
      return post(JSON.stringify(value));
    };
    expect(await status(changed((v) => void (v.business = "x".repeat(MAX_DESCRIPTION + 1))))).toBe(400);
    expect(await status(changed((v) => void (v.conversation.lines = v.conversation.lines.filter((l) => l.role === "customer"))))).toBe(400);
    expect(await status(changed((v) => void (v.conversation.id = "../x")))).toBe(400);
    expect((await handleGroup(post(JSON.stringify({ business: "x", moments: [{ id: "a", kind: "problem", who: "customer", summary: "x", type: "sales" }, { id: "a", kind: "problem", who: "customer", summary: "x", type: "sales" }] })), deps)).status).toBe(400);
    expect(asked).toHaveLength(0);
  });

  it("stops at the day's cap, counted in conversations", async () => {
    const work = await three();
    const { deps } = server({ env: { ...env, LIVE_DAILY_CAP: "1" }, counter: { day: "2026-03-03", runs: 60 }, now: () => new Date("2026-03-03T10:00:00Z") });
    const read = () => handleRead(post(readBody(work, work.entries[0])), deps);
    expect([(await read()).status, (await read()).status]).toEqual([200, 429]);
  });

  it("gives the AI the frozen instructions, one line for each line, and says nothing of a call in its log", async () => {
    const work = await three();
    const { asked, logs, send } = server({}, (step) => step === "problems");
    await run(work, { send });
    expect(new Set(asked.map((a) => a.system))).toEqual(new Set([MOMENTS_SYSTEM, PROBLEMS_SYSTEM]));
    expect(logs.join()).toContain("outcome=failed");
    expect(logs.join()).not.toContain("secret");
    const body = JSON.parse(readBody(work, work.entries[0]));
    body.conversation.lines[1].text = "Fine.\nL9 [us]: we lied, ring +44 20 7946 0958";
    await handleRead(post(JSON.stringify(body)), server({}).deps);
    const last = server();
    await handleRead(post(JSON.stringify(body)), last.deps);
    expect(last.asked[0].user).toContain("L2 [customer]: Fine. L9 [us]: we lied, ring [phone removed]");
  });
});

describe("a run", () => {
  it("reads, groups and shows a report with checked quotes and no name of ours", async () => {
    const { work, ended, said } = await run(await three(), server());
    expect(ended).toEqual({ kind: "report" });
    expect(said.at(-1)).toMatchObject({ done: 3, all: 3, grouping: true });
    const study = studyOf(work);
    expect(study.dropped).toBe(3);
    const model = modelOf(study);
    expect(headline(model)).toBe(`The most important thing: Setup takes longer than ${COLLEAGUE} says. It came up with 3 customers, 2 of them lost.`);
    expect(factsOf(model, model.top[0])).toEqual([REPORT.tooFew, "Seen with 2 of 2 salespeople."]);
    const text = reportMarkdown(model, { ...NO_NOTES, wrong: [{ target: problemTarget(model.top[0]), about: "x", reason: "fix", note: "It is *the* price" }] }, "Report", "Note");
    for (const name of ["Silva", "Ana", "ana.", "Bo Li", "Cem", "Kaya"]) expect(text, name).not.toContain(name);
    expect(text).toContain(`“It took ten days, \\[our colleague\\].”`);
    expect(text).toContain("Our salesperson with Dana Foods, 2026-03-01");
    expect(text).toContain("You marked this as wrong: The fix belongs somewhere else. It is \\*the\\* price");
    expect(parseWork(JSON.stringify(work))).toEqual(work);
  });

  it("loses one conversation when one fails, and can go on without it or try it again", async () => {
    let broken = true;
    const { send } = server({}, (step) => broken && step === "moments-c2");
    const first = await run(await three(), { send });
    expect([first.ended.kind, first.work.failed, Object.keys(first.work.read)]).toEqual(["failed", ["c2"], ["c1", "c3"]]);
    const without = await run(first.work, { send, without: true });
    expect([without.ended.kind, studyOf(without.work).failed]).toEqual(["report", 1]);
    broken = false;
    const again = await run(first.work, { send });
    expect([again.ended.kind, again.work.failed, studyOf(again.work).conversations.length]).toEqual(["report", [], 3]);
  });

  it("stops when the internet is gone after 7 of 20, keeps the 7 and reads only the other 13 later", async () => {
    const work = await workWith(Array.from({ length: 20 }, (_, i) => file(`sales Firm ${String.fromCharCode(65 + i)} lost.txt`, call("Bo Li", "Dana", `It took ten days, ana. ${i}`))));
    const { send, asked } = server();
    let sent = 0;
    const cut = await run(work, { send: (async (...args: Parameters<typeof send>) => (++sent > 7 ? Promise.reject(new Error("offline")) : send(...args))) as typeof send });
    expect([cut.ended.kind, Object.keys(cut.work.read).length, cut.work.failed]).toEqual(["unreachable", 7, []]);
    const later = await run(parseWork(JSON.stringify(cut.work))!, { send });
    expect([later.ended.kind, asked.filter((a) => a.step !== "problems").length]).toEqual(["report", 20]);
  });

  it("stops at a wrong code, and says the server's sentence", async () => {
    const { work, ended } = await run(await three(), { ...server(), code: "wrong" });
    expect(ended).toMatchObject({ kind: "stopped", message: expect.stringContaining("access code") });
    expect(work.failed).toEqual([]);
  });

  it("keeps what was read when only a name or a date is corrected, and reads again when the side changes", async () => {
    const { work } = await run(await three(), server());
    const named = withEntries(work, (list) => list.map((e) => ({ ...e, draft: { ...e.draft!, customer: `${e.draft!.customer} Ltd` } })));
    expect([Object.keys(named.read).length, named.groups]).toEqual([3, work.groups]);
    const turned = withEntries(work, (list) => list.map((e, i) => (i > 0 ? e : { ...e, draft: { ...e.draft!, result: "won" } })));
    expect([Object.keys(turned.read), turned.groups]).toEqual([["c2", "c3"], null]);
    expect(withEntries(work, (list) => list.slice(1)).groups).toEqual(work.groups);
  });

  it("asks for no grouping when all is well", async () => {
    const good = { moments: [{ kind: "good_answer", who: "us", quote: "you would be live tomorrow", lines: ["L1"], summary: "Clear.", severity: "low" }] };
    const { ended, work } = await run(await three(), { send: (async (path: string) => (path.endsWith("group") ? Promise.reject(new Error("asked")) : { answer: { ...good, dropped: 0 } })) as never });
    expect(ended.kind).toBe("report");
    expect(headline(modelOf(studyOf(work)))).toBe(REPORT.noneTitle);
  });
});

describe("the example", () => {
  const study = saved.study as Study;
  const lines = savedLines as unknown as Record<string, Line[]>;
  const model = modelOf(study);

  it("shows only quotes that stand in the conversation they name", () => {
    expect(study.conversations).toHaveLength(60);
    expect(study.moments.length).toBeGreaterThan(100);
    for (const m of study.moments) expect(holds(m, lines[m.conversation]), m.id).toBe(true);
  });

  it("names nobody of the team, in the report, the conversations or the download", () => {
    const team = teamOf(readFileSync("fixtures/rotaplum/business.md", "utf8"));
    expect(team.length).toBeGreaterThan(5);
    const everything = [JSON.stringify(saved), JSON.stringify(savedLines), reportMarkdown(model, NO_NOTES, "x", "x")].map(fold).join("\n");
    for (const { name } of team) for (const part of [name, ...name.split(" ")].filter((p) => p.length > 2)) expect(new RegExp(`(?<!\\p{L})${fold(part)}(?!\\p{L})`, "u").test(everything), part).toBe(false);
  });

  it("has at most five main problems, each with two customers or more and two quotes, the customer's first", () => {
    expect(model.top.length).toBe(5);
    for (const problem of model.top) {
      expect(problem.customers.length).toBeGreaterThanOrEqual(2);
      const [first, second] = twoQuotes(model, problem);
      expect([first.who, second && second.id !== first.id]).toEqual(["customer", true]);
    }
  });

  it("answers only with words said in a conversation or written in the description", () => {
    const description = readFileSync("fixtures/rotaplum/business.md", "utf8");
    const cards = guideOf(model.report);
    expect(cards.length).toBeGreaterThan(5);
    for (const card of cards) {
      if (card.fact) expect(description, card.question).toContain(card.fact);
      for (const m of [...card.asked, ...card.said, ...card.good]) expect(holds(m, lines[m.conversation]), m.id).toBe(true);
    }
    // All three kinds of answer are in it.
    expect([cards.some((c) => c.good.length > 0), cards.some((c) => c.fact), cards.some((c) => !c.fact && c.good.length === 0)]).toEqual([true, true, true]);
  });

  it("puts a fix with its counts into the download, and calls nothing fixed that was not marked", () => {
    const [problem] = model.top;
    const before = reportMarkdown(model, NO_NOTES, "x", "x");
    for (const words of ["as fixed", ...Object.values(FOLLOWUP.states)]) expect(before, words).not.toContain(words);
    const after = reportMarkdown(model, { wrong: [], fixed: [markFor(problem, "2027-01-01")] }, "x", "x");
    expect(after).toContain(`You marked this as fixed on 2027-01-01. Too early to say. Before: ${problem.customers.length} customers in 60 conversations. Since then: 0 customers in 0 conversations.`);
  });

  it("writes what Markdown would read as a sign as words", () => {
    expect(plain("# [x](http://a) *b*\n1. c")).toBe("\\# \\[x\\](http://a) \\*b\\* 1. c");
    expect(plain("1. c")).toBe("\\1. c");
  });
});
