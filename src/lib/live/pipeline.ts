import type { GroqClient } from "../ai/groq";
import { EXTRACT_SYSTEM, extractUser, GROUP_SYSTEM, groupUser, PROMPT_HASH } from "../ai/prompts";
import { cleanGrouping, extractionSchema, groupingSchema } from "../ai/schemas";
import { MAX_EXTRACT_TOKENS, MAX_GROUP_TOKENS } from "../day0/pipeline";
import { verifyFindings } from "../evidence/verify";
import { shownSummary } from "../insights/summary";
import type { Kind, Severity } from "../insights/types";
import type { Transcript } from "../transcript/parse";
import { redactText, redactTranscript } from "../transcript/redact";

// Live mode's reading of a visitor's calls: redaction (code), one extraction for each call (AI), the quote check (code), one grouping (AI).
// Severity comes with the extraction. Nothing here counts: the browser does that from what is returned. Nothing is kept or written.

/** The one thing a service must do. The tests give a made-up one; live mode gives OpenRouter. */
export type Provider = Pick<GroqClient, "chat">;

export type LiveFinding = { id: string; kind: Kind; severity: Severity | null; summary: string; quote: string; lines: string[] };

export type LiveResult = {
  /** In the order the calls were sent. `dropped`: findings whose quote the code did not find in the customer's words. */
  calls: { findings: LiveFinding[]; dropped: number }[];
  themes: { name: string; findingIds: string[] }[];
  /** Ids of findings the grouping put in no theme. */
  ungrouped: string[];
};

export const EXTRACTS_AT_ONCE = 4;

/** A summary as live mode shows it and sends it on to be grouped: through the pronoun gate, then redaction. */
export const liveSummary = (summary: string): string => redactText(shownSummary(summary)).text;

export async function readLive(transcripts: readonly Transcript[], provider: Provider): Promise<LiveResult> {
  // Redacted here too, whatever the caller did: nothing with an address or a number in it can be put in a request.
  const calls = transcripts.map((transcript) => redactTranscript(transcript).transcript);
  const read = new Array<ReturnType<typeof verifyFindings<(typeof extractionSchema._output)["findings"][number]>>>(calls.length);

  let next = 0;
  let failed = false;
  async function worker() {
    while (!failed && next < calls.length) {
      const i = next++;
      try {
        const { data } = await provider.chat({
          step: `extract-${i + 1}`,
          promptHash: PROMPT_HASH,
          system: EXTRACT_SYSTEM,
          user: extractUser(calls[i].lines),
          schema: extractionSchema,
          maxCompletionTokens: MAX_EXTRACT_TOKENS,
        });
        read[i] = verifyFindings(data.findings, calls[i].lines);
      } catch (error) {
        // No further call is started once one has failed.
        failed = true;
        throw error;
      }
    }
  }
  // Calls already on their way are waited for even when one has failed, so that nothing is still being sent after the answer.
  const ended = await Promise.allSettled(Array.from({ length: Math.min(EXTRACTS_AT_ONCE, calls.length) }, worker));
  const failure = ended.find((end) => end.status === "rejected");
  if (failure) throw failure.reason;

  let count = 0;
  const results = read.map(({ kept, dropped }) => ({
    dropped: dropped.length,
    findings: kept.map(({ kind, severity, summary, quote, lines }): LiveFinding => ({ id: `F${++count}`, kind, severity, summary: liveSummary(summary), quote, lines })),
  }));

  const findings = results.flatMap((call) => call.findings);
  const ids = findings.map((f) => f.id);
  if (findings.length === 0) return { calls: results, themes: [], ungrouped: [] };
  const { data } = await provider.chat({ step: "group", promptHash: PROMPT_HASH, system: GROUP_SYSTEM, user: groupUser(findings), schema: groupingSchema, maxCompletionTokens: MAX_GROUP_TOKENS });
  const grouping = cleanGrouping(data, ids);
  return { calls: results, themes: grouping.themes, ungrouped: grouping.missing };
}
