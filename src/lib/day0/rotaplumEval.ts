import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ZodError } from "zod";
import { anthropicClient, anthropicSend, LONG_ANSWER_MS } from "../ai/anthropic";
import { BUSINESS_PROMPT_HASH } from "../ai/businessPrompts";
import { createClaudeClient, createLimiter } from "../ai/claude";
import type { GroqClient } from "../ai/groq";
import { CLAUDE_LIMITS, CLAUDE_PRICES, MODEL, STEPS, type ClaudeSetting } from "../ai/models";
import { createOpenRouterClient } from "../ai/openrouter";
import { promptSize } from "../ai/claude";
import { MOMENTS_SYSTEM, momentsUser } from "../ai/businessPrompts";
import { groupMoments, readMoments } from "../business/analyse";
import { customerKey, type Conversation } from "../business/conversation";
import { buildReport, type Problem, type Report } from "../business/report";
import { teamOf, withoutTeam } from "../business/team";
import type { Group, Moment } from "../business/types";
import { requireSetting } from "../config";
import { MAX_ROUND_1_RUNS, nightFetch, nightLimit, openLedger, savedChat, SHARE } from "./night";
import { conversationFor, PRIVATE, readBusiness, readConversations } from "./rotaplum";
import { answersSchema, marks, score, type Answers, type Score } from "./rotaplumScore";

// npm run eval -- --rotaplum: the business report on the invented company, scored against its planted problems (PQ-59).

type Chat = GroqClient["chat"];
type Setting = "open" | ClaudeSetting;
export type Candidate = { moments: Setting; problems: Setting };

const haiku = (step: "moments" | "problems", effort: ClaudeSetting["effort"]): ClaudeSetting => ({ model: "claude-haiku-5-5", effort, maxTokens: CLAUDE_LIMITS[step].maxTokens });
const sonnet = (step: "moments" | "problems", effort: ClaudeSetting["effort"]): ClaudeSetting => ({ model: "claude-sonnet-5-6", effort, maxTokens: CLAUDE_LIMITS[step].maxTokens });

/** What can be compared on round 1. "table" is what the product uses (models.ts), and the only one that may run on all 60. */
export const CANDIDATES: Record<string, Candidate> = {
  open: { moments: "open", problems: "open" },
  haiku: { moments: haiku("moments", "medium"), problems: haiku("problems", "medium") },
  "haiku-high": { moments: haiku("moments", "high"), problems: haiku("problems", "high") },
  sonnet: { moments: sonnet("moments", "medium"), problems: sonnet("problems", "medium") },
  "sonnet-low": { moments: sonnet("moments", "low"), problems: sonnet("problems", "medium") },
  "high-medium": { moments: haiku("moments", "high"), problems: haiku("problems", "medium") },
  mixed: { moments: haiku("moments", "high"), problems: sonnet("problems", "medium") },
};

const fromTable = (step: "moments" | "problems"): Setting => {
  const entry = STEPS[step];
  return entry.provider === "openrouter" ? "open" : { model: entry.model, ...CLAUDE_LIMITS[step] };
};

const nameOf = (setting: Setting) => (setting === "open" ? MODEL : `${setting.model}, effort ${setting.effort}`);
const keyOf = (candidate: Candidate) => `${nameOf(candidate.moments)} | ${nameOf(candidate.problems)}`;

/** Requests under way at one time, in all runs together. */
const CALLS_AT_ONCE = 12;

export type Run = { conversations: Conversation[]; moments: Moment[]; dropped: number; groups: Group[]; report: Report };

/** One whole reading: every conversation, then the groups, then the report. Used with a made-up chat by the tests. */
export async function readAll(conversations: Conversation[], description: string, chat: Chat): Promise<Run> {
  const team = teamOf(description);
  const business = withoutTeam(description, team);
  // All are waited for, also when one fails: an answer that is on its way is paid, and is saved for the next try.
  const ended = await Promise.allSettled(conversations.map((conversation) => readMoments(business, conversation, team, chat)));
  const read = ended.map((end) => {
    if (end.status === "rejected") throw end.reason;
    return end.value;
  });
  const moments = read.flatMap((r) => r.moments);
  const groups = await groupMoments(business, moments, new Map(conversations.map((c) => [c.id, c.type])), team, chat);
  return { conversations, moments, dropped: read.reduce((sum, r) => sum + r.dropped, 0), groups, report: buildReport(conversations, moments, groups) };
}

export function scoreRun(run: Run, answers: Answers): Score {
  const among = new Map(run.conversations.map((c) => [c.id, { customer: customerKey(c.customer), text: c.lines.map((line) => line.text).join(" ") }]));
  const all = [...run.report.main, ...run.report.onePerson, ...run.report.once];
  const reported = (p: Problem) => ({ title: p.title, fix: p.fix, conversations: p.conversations });
  return score(answers, { main: run.report.main.map(reported), onePerson: run.report.onePerson.map(reported), quotes: all.flatMap((p) => [...p.moments, ...p.good]) }, among);
}

const totals = (s: Score) => `quotes not in the conversation ${s.quotesNotFound} of ${s.quotes}; problems found ${s.found.length} of ${s.planted}; conversations with nothing wrong used ${s.falseAlarms.length} of ${s.nothingWrong}; fix right ${s.fixRight.length} of ${s.planted}`;

export type RotaplumEval = {
  args: string[];
  env: Record<string, string | undefined>;
  loadSettings: () => void;
  say: (line: string) => void;
  /** Keeps one finished run whole. */
  keep: (name: string, value: unknown) => void;
};

function readAnswers(): Answers {
  try {
    return answersSchema.parse(JSON.parse(readFileSync(join(PRIVATE, "answers", "answers.json"), "utf8")));
  } catch (error) {
    // Only where it is wrong: the words of the answers are not printed.
    throw new Error(`The answers could not be read${error instanceof ZodError ? `: ${error.issues.slice(0, 5).map((i) => `${i.path.join(".")} (${i.code})`).join(", ")}` : "."}`);
  }
}

export async function rotaplumEval({ args, env, loadSettings, say, keep }: RotaplumEval): Promise<number> {
  const all = args.includes("--all");
  const dry = args.includes("--dry");
  const names = args.find((a) => a.startsWith("--model="))?.slice(8).split(",") ?? [];
  const times = Number(args.find((a) => a.startsWith("--runs="))?.slice(7) ?? (all ? 3 : 1));
  if (all === args.includes("--round-1")) {
    say("Say which conversations: --round-1 or --all.");
    return 1;
  }
  const chosen: { name: string; candidate: Candidate }[] = names.length > 0 ? names.map((name) => ({ name, candidate: CANDIDATES[name] })) : [{ name: "table", candidate: { moments: fromTable("moments"), problems: fromTable("problems") } }];
  if (chosen.some((c) => !c.candidate) || !(times >= 1 && times <= 3) || (all && names.length > 0)) {
    say(`Use --model= with --round-1 only, from: ${Object.keys(CANDIDATES).join(", ")}, with commas between. --runs= is 1 to 3.`);
    return 1;
  }
  const limitUsd = nightLimit(env);
  const description = readBusiness();
  const conversations = readConversations(all).map((item) => conversationFor(item, description));
  const business = withoutTeam(description, teamOf(description));
  say(`Rotaplum, invented: ${conversations.length} conversations, ${times} run${times === 1 ? "" : "s"} each; prompt ${BUSINESS_PROMPT_HASH}`);
  for (const { name, candidate } of chosen) {
    say(`${name}: moments ${nameOf(candidate.moments)}; problems ${nameOf(candidate.problems)}`);
    if (candidate.moments === "open") continue;
    const price = CLAUDE_PRICES[candidate.moments.model];
    const input = conversations.reduce((sum, c) => sum + promptSize(MOMENTS_SYSTEM, momentsUser(business, c)), 0);
    say(`  about ${input} tokens in for the moments of one run: $${((input * price.input) / 1_000_000).toFixed(3)}, and the answers on top`);
  }
  if (dry) {
    say(`dry run: nothing is sent. ${limitUsd === null ? "PINQUOTE_NIGHT_USD is not set." : `The night's limit is $${limitUsd}.`}`);
    return 0;
  }
  if (limitUsd === null) {
    say("Nothing was sent. A paid run needs PINQUOTE_NIGHT_USD, set by the owner: the most the whole night may cost, in US dollars.");
    return 1;
  }
  const ledger = openLedger();
  const answers = readAnswers();
  const frozen = `${BUSINESS_PROMPT_HASH} | ${keyOf(chosen[0].candidate)}`;
  if (all) {
    if (ledger.data.frozen && ledger.data.frozen !== frozen) {
      say("Nothing was sent: the final run has started with other instructions or models, and they may not change after that.");
      return 1;
    }
    ledger.data.frozen = frozen;
  } else {
    if (ledger.data.frozen) say("Note: the final run has started. A run on round 1 can change nothing any more.");
    // A run that is paid already is read from its saved answers.
    const paid = (candidate: Candidate, n: number) => ledger.data.round1Runs.some((run) => run.endsWith(` ${BUSINESS_PROMPT_HASH} | ${keyOf(candidate)} | run ${n}`));
    const unpaid = chosen.flatMap(({ candidate }) => Array.from({ length: times }, (_, i) => i + 1).filter((n) => !paid(candidate, n))).length;
    if (ledger.data.round1Runs.length + unpaid > MAX_ROUND_1_RUNS) {
      say(`Nothing was sent: ${ledger.data.round1Runs.length} of ${MAX_ROUND_1_RUNS} paid runs on round 1 are used.`);
      return 1;
    }
  }
  ledger.save();

  loadSettings();
  const fetcher = nightFetch(fetch, ledger, limitUsd);
  const uses = chosen.flatMap(({ candidate }) => [candidate.moments, candidate.problems]);
  const openRouter = uses.includes("open") ? createOpenRouterClient({ apiKey: requireSetting("OPENROUTER_API_KEY", env), fetcher }) : null;
  const anthropic = uses.some((s) => s !== "open") ? anthropicSend(anthropicClient(requireSetting("ANTHROPIC_API_KEY", env), fetcher, LONG_ANSWER_MS, 8)) : null;

  // Side by side in this one process, so that they share the one ledger. Each says its lines when it is done.
  const jobs = chosen.flatMap((c) => Array.from({ length: times }, (_, i) => ({ ...c, n: i + 1 })));
  // One limit for all of them: 36 requests at once were refused as too many.
  const shared = createLimiter(CALLS_AT_ONCE);
  const ended = await Promise.allSettled(
    jobs.map(async ({ name, candidate, n }) => {
      const claude = createClaudeClient({
        send: anthropic ?? (() => Promise.reject(new Error("no Claude"))),
        dailyCalls: 2_000,
        counter: { day: "", calls: 0 },
        limit: shared,
        settings: Object.fromEntries((["moments", "problems"] as const).flatMap((step) => (candidate[step] === "open" ? [] : [[step, candidate[step]]]))),
      });
      const chat: Chat = (request) => (candidate[request.step.split("-")[0] as "moments" | "problems"] === "open" ? openRouter!.chat({ ...request, model: MODEL }) : claude.chat(request));
      const started = Date.now();
      const used = { in: 0, out: 0, usd: 0, requests: 0 };
      const counted: Chat = async (request) => {
        // By this step's own model, so that two candidates that share a step share its answers. The final runs read everything afresh.
        const own = nameOf(candidate[request.step.split("-")[0] as "moments" | "problems"]);
        const answer = await savedChat(chat, `${own} | ${own} | ${all ? "final " : ""}run ${n}`)(request);
        if (answer.log.requests > 0) {
          if (used.requests === 0 && !all) {
            ledger.data.round1Runs.push(`${new Date().toISOString()} ${BUSINESS_PROMPT_HASH} | ${keyOf(candidate)} | run ${n}`);
            ledger.save();
          }
          used.requests += answer.log.requests;
          used.in += answer.log.promptTokens;
          used.out += answer.log.completionTokens;
          used.usd += answer.log.costUsd;
        }
        return answer;
      };
      const run = await readAll(conversations, description, counted);
      const s = scoreRun(run, answers);
      const m = marks(s);
      keep(`${all ? "all" : "round-1"}-${BUSINESS_PROMPT_HASH}-${name}-${n}`, {
        prompt: BUSINESS_PROMPT_HASH,
        models: keyOf(candidate),
        // For all 60, numbers only: which one was missed is not written down.
        score: all ? { ...s, found: s.found.length, missed: s.missed.length, falseAlarms: s.falseAlarms.length, fixRight: s.fixRight.length } : s,
        used,
        moments: run.moments,
        groups: run.groups,
        dropped: run.dropped,
      });
      say(`${name}, run ${n}: ${totals(s)}`);
      if (all) say(`  pass marks: quotes ${m.quotes ? "pass" : "FAIL"}, found ${m.found ? "pass" : "FAIL"}, nothing wrong ${m.falseAlarms ? "pass" : "FAIL"}, fix ${m.fix ? "pass" : "FAIL"}`);
      else details(run, s, answers, say);
      say(`  ${run.moments.length} moments kept, ${run.dropped} dropped by code; ${run.report.main.length} main, ${run.report.onePerson.length} with one person, ${run.report.once.length} once; tokens ${used.in} in, ${used.out} out; ${((Date.now() - started) / 1000).toFixed(0)} seconds; $${used.usd.toFixed(4)}`);
      return !all || Object.values(m).every(Boolean);
    }),
  );
  let passed = true;
  ended.forEach((end, i) => {
    if (end.status === "fulfilled") passed &&= end.value;
    else {
      passed = false;
      say(`${jobs[i].name}, run ${jobs[i].n}: stopped. ${end.reason instanceof Error ? end.reason.message : "The run failed."}`);
    }
  });
  say(`the night so far: $${ledger.spent().toFixed(4)} of $${limitUsd} (nothing is sent past $${(limitUsd * SHARE).toFixed(2)}); paid runs on round 1: ${ledger.data.round1Runs.length} of ${MAX_ROUND_1_RUNS}`);
  return passed ? 0 : 2;
}

/** Round 1 only: what was found and what was not, by title, to improve the instructions with. */
function details(run: Run, s: Score, answers: Answers, say: (line: string) => void): void {
  const ids = new Set(run.conversations.map((c) => c.id));
  for (const p of answers.problems) {
    const mine = [...new Set(p.evidence.map((e) => e.conversation).filter((id) => ids.has(id)))];
    if (mine.length === 0) continue;
    const state = s.found.includes(p.id) ? (s.fixRight.includes(p.id) ? "found" : "found, fix WRONG") : s.missed.includes(p.id) ? "MISSED" : "not asked for in round 1";
    say(`  planted ${p.id} [${p.fix}, ${p.scope}] ${p.title} (${mine.join(" ")}): ${state}`);
  }
  for (const [where, list] of [["main", run.report.main], ["one person", run.report.onePerson], ["once", run.report.once]] as const) {
    for (const p of list) say(`  ${where}: [${p.fix}] ${p.title} (${p.conversations.join(" ")})${p.good.length ? ` good: ${p.good.map((g) => g.conversation).join(" ")}` : ""}`);
  }
  if (s.falseAlarms.length > 0) say(`  nothing wrong, but used: ${s.falseAlarms.join(" ")}`);
}
