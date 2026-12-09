import { createHash } from "node:crypto";
import type { z } from "zod";
import { AiError, estimateTokens, type CallLog, type GroqClient } from "../ai/groq";
import { RequestTooLargeError } from "../ai/pacer";
import { EXTRACT_SYSTEM, extractUser, GROUP_SYSTEM, groupUser, PROMPT_HASH } from "../ai/prompts";
import { cleanGrouping, extractionSchema, groupingSchema, type CleanedGrouping, type Finding } from "../ai/schemas";
import { verifyFindings, type Verification } from "../evidence/verify";
import { checkInput } from "../transcript/gate";
import type { Transcript } from "../transcript/parse";
import { redactTranscript } from "../transcript/redact";
import type { CallFile } from "./key";

// The Day 0 run: gate and redaction (code), one extraction call for each transcript (AI), the quote check (code), one grouping call (AI).
// The calls set apart (set B) are read the same way, but their findings are never grouped.
// Every answer is saved as it arrives, so that a run that stops goes on where it stopped.

// 17 calls are planned (12 transcripts, 4 of set B and the grouping). The reviewer set the cap: docs/rounds/PQ-05c.md.
export const TOKEN_CAP = 110_000;
export const MAX_EXTRACT_TOKENS = 3_500;
export const MAX_GROUP_TOKENS = 3_000;

export type Prepared = { id: string; transcript: Transcript };

export class GateError extends Error {
  constructor(call: string, message: string) {
    super(`${call} was refused by the input gate: ${message}`);
    this.name = "GateError";
  }
}

/** Gate, then redaction. Nothing refused or unredacted gets past here. */
export function prepare(calls: readonly CallFile[]): Prepared[] {
  return calls.map((call) => {
    const gate = checkInput(call.text, { customer: call.customer });
    if (!gate.ok) throw new GateError(call.id, gate.message);
    return { id: call.id, transcript: redactTranscript(gate.transcript).transcript };
  });
}

export type Plan = { calls: { step: string; lines: number; inputTokens: number; maxOutputTokens: number }[]; inputTokens: number; maxTokens: number };

/** What a run would send, worked out without sending anything. The grouping input is a guess: it depends on what is found. */
export function plan(prepared: readonly Prepared[]): Plan {
  const calls = prepared.map(({ id, transcript }) => ({
    step: `extract-${id}`,
    lines: transcript.lines.length,
    inputTokens: estimateTokens(EXTRACT_SYSTEM) + estimateTokens(extractUser(transcript.lines)),
    maxOutputTokens: MAX_EXTRACT_TOKENS,
  }));
  calls.push({ step: "group", lines: 0, inputTokens: estimateTokens(GROUP_SYSTEM) + 1_200, maxOutputTokens: MAX_GROUP_TOKENS });
  const inputTokens = calls.reduce((sum, c) => sum + c.inputTokens, 0);
  return { calls, inputTokens, maxTokens: inputTokens + calls.reduce((sum, c) => sum + c.maxOutputTokens, 0) };
}

export type Saved = { inputHash: string; data: unknown; log: CallLog };

export type Store = { load: (step: string) => Saved | null; save: (step: string, saved: Saved) => void };

export type Extraction = { id: string; transcript: Transcript; findings: Finding[]; verification: Verification<Finding>; log: CallLog };

export type IdFinding = Verification<Finding>["kept"][number] & { id: string; callId: string };

export type Read = { extractions: Extraction[]; findings: IdFinding[] };

export type Complete = Read & { complete: true; apart: Read; grouping: CleanedGrouping; groupLog: CallLog | null };

export type Incomplete = { complete: false; done: string[]; failed: { step: string; message: string }[]; notTried: string[] };

export type Outcome = Complete | Incomplete;

const hashOf = (system: string, user: string) => createHash("sha256").update(`${system}\0${user}`).digest("hex").slice(0, 16);

/** The findings the quote check kept, numbered in the order of their calls. */
function numbered(extractions: readonly Extraction[], prefix: string): IdFinding[] {
  const findings = extractions.flatMap((e) => e.verification.kept.map((kept) => ({ ...kept, id: "", callId: e.id })));
  findings.forEach((finding, i) => (finding.id = `${prefix}${i + 1}`));
  return findings;
}

/** A cap, a used-up limit, a refused key or no connection: there is no use trying the next call. */
const stopsTheRun = (error: unknown) => error instanceof AiError && error.kind !== "invalid_answer";

/** The run made again from its saved answers, to score it once more. It saves nothing, and stops where a call would be made. */
export function replay(prepared: readonly Prepared[], apart: readonly Prepared[], load: Store["load"]): Promise<Outcome> {
  const chat: GroqClient["chat"] = async ({ step }) => {
    throw new Error(`A saved answer is missing or was made for other input, so this would call the model at "${step}". Nothing was sent or written.`);
  };
  return runDay0({ prepared, apart, chat, store: { load, save: () => {} } });
}

/** `groupSummary`: what a summary becomes before it is grouped. Left out: Day 0's way, as the model wrote it. */
export async function runDay0(options: { prepared: readonly Prepared[]; apart: readonly Prepared[]; chat: GroqClient["chat"]; store: Store; say?: (message: string) => void; groupSummary?: (summary: string) => string }): Promise<Outcome> {
  const say = options.say ?? (() => {});
  const done: string[] = [];
  const failed: Incomplete["failed"] = [];
  let stopped = false;

  async function ask<T>(step: string, system: string, user: string, schema: z.ZodType<T>, maxCompletionTokens: number): Promise<{ data: T; log: CallLog }> {
    const inputHash = hashOf(system, user);
    const saved = options.store.load(step);
    if (saved && saved.inputHash === inputHash) {
      // Saved data has been through the schema once already, which may have changed its shape: it is used as it is.
      say(`${step}: answered in an earlier run, not asked again`);
      return { data: saved.data as T, log: saved.log };
    }
    const { data, log } = await options.chat({ step, promptHash: PROMPT_HASH, system, user, schema, maxCompletionTokens });
    options.store.save(step, { inputHash, data, log });
    return { data, log };
  }

  const fail = (step: string, error: unknown) => {
    if (!(error instanceof AiError) && !(error instanceof RequestTooLargeError)) throw error;
    failed.push({ step, message: error.message });
    stopped ||= stopsTheRun(error);
  };

  const extractions: Extraction[] = [];
  const notTried: string[] = [];
  for (const { id, transcript } of [...options.prepared, ...options.apart]) {
    const step = `extract-${id}`;
    if (stopped) {
      notTried.push(step);
      continue;
    }
    try {
      const { data, log } = await ask(step, EXTRACT_SYSTEM, extractUser(transcript.lines), extractionSchema, MAX_EXTRACT_TOKENS);
      extractions.push({ id, transcript, findings: data.findings, verification: verifyFindings(data.findings, transcript.lines), log });
      done.push(step);
    } catch (error) {
      fail(step, error);
    }
  }
  if (failed.length > 0) return { complete: false, done, failed, notTried: [...notTried, "group"] };

  const apartIds = new Set(options.apart.map((a) => a.id));
  const main = extractions.filter((e) => !apartIds.has(e.id));
  const others = extractions.filter((e) => apartIds.has(e.id));
  const findings = numbered(main, "F");
  const read = { complete: true as const, extractions: main, findings, apart: { extractions: others, findings: numbered(others, "B") } };
  const ids = findings.map((f) => f.id);
  if (findings.length === 0) return { ...read, grouping: cleanGrouping({ themes: [] }, ids), groupLog: null };

  try {
    const grouped = options.groupSummary ? findings.map((f) => ({ ...f, summary: options.groupSummary!(f.summary) })) : findings;
    const { data, log } = await ask("group", GROUP_SYSTEM, groupUser(grouped), groupingSchema, MAX_GROUP_TOKENS);
    return { ...read, grouping: cleanGrouping(data, ids), groupLog: log };
  } catch (error) {
    fail("group", error);
    return { complete: false, done, failed, notTried: [] };
  }
}
