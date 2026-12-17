import { z } from "zod";
import { LIVE } from "../app/wording";
import type { DemoFinding, DemoModel } from "../demo/view";
import { cleanGrouping } from "../lib/ai/schemas";
import { verifyFindings } from "../lib/evidence/verify";
import { shownSummary } from "../lib/insights/summary";
import { KINDS, SEVERITIES } from "../lib/insights/types";
import { MAX_LINES } from "../lib/live/limits";
import type { LiveResult } from "../lib/live/pipeline";
import { checkInput, checkTranscript, type RefusalReason } from "../lib/transcript/gate";
import { promptLine, type Line } from "../lib/transcript/parse";
import { EMAIL_REMOVED, PHONE_REMOVED, redactText, redactTranscript } from "../lib/transcript/redact";

// Live mode in the browser. Pure code: what a pasted call becomes before it is sent, what is sent, and the page's model made from the answer.

export type Prepared =
  | { ok: false; message: string; reason?: RefusalReason }
  /** `speakers` and `speaker` are as written in the pasted text; `lines` are as they will be sent. `renamed`: the names put in place of a speaker shown by an address or a number. */
  | { ok: true; speakers: string[]; speaker: string; guessed: string | null; lines: Line[]; renamed: string[]; emails: number; phones: number };

/** The gate, then redaction. `speaker`: the visitor's choice of customer, when it is still one of the speakers. */
export function prepareCall(text: string, speaker = ""): Prepared {
  let gate = checkInput(text);
  if (!gate.ok) return gate;
  const chosen = gate.transcript.speakers.includes(speaker);
  if (chosen) gate = checkInput(text, { customer: speaker });
  if (!gate.ok) return gate;
  const { speakers, customer, warnings } = gate.transcript;
  const redacted = redactTranscript(gate.transcript);
  // A removal can make a line longer than what it replaced.
  const after = checkTranscript(redacted.transcript);
  if (!after.ok) return after;
  const lines = redacted.transcript.lines.map(({ id, speaker, role, text }): Line => ({ id, speaker, role, text }));
  if (lines.length > MAX_LINES) return { ok: false, message: LIVE.tooManyLines };
  // A speaker's own label can be an address or a number: it is replaced too, and counted with the rest.
  const labels = speakers.map((label, i) => ({ found: redactText(label), as: redacted.transcript.speakers[i] }));
  const count = (kind: "emails" | "phones") => redacted[kind] + labels.reduce((sum, label) => sum + label.found[kind], 0);
  const renamed = labels.filter((label) => label.found.emails + label.found.phones > 0).map((label) => label.as);
  return { ok: true, speakers, speaker: customer!, guessed: chosen ? null : (warnings[0] ?? null), lines, renamed, emails: count("emails"), phones: count("phones") };
}

const REMOVALS = new RegExp(`(${[EMAIL_REMOVED, PHONE_REMOVED].map((mark) => mark.replace(/[[\]]/g, "\\$&")).join("|")})`);

/** A line as the visitor sees it before sending: in pieces, every second one being where something was removed. Joined, they are the line itself. */
export function previewPieces(line: Line, renamed: readonly string[]): string[] {
  const text = promptLine(line);
  if (!renamed.includes(line.speaker)) return text.split(REMOVALS);
  const at = text.indexOf(`${line.speaker}: `);
  return [text.slice(0, at), line.speaker, ...text.slice(at + line.speaker.length).split(REMOVALS)];
}

export type LiveCall = { name: string; plan: string; country: string; lines: Line[] };

/** The calls of a saved session, as the form holds a call: its text one turn to a line, and who the customer is. For "Add calls" over results already kept. */
export const callsAsDrafts = (calls: readonly LiveCall[]) =>
  calls.map((call) => ({
    name: call.name,
    plan: call.plan,
    country: call.country,
    text: call.lines.map(({ speaker, text }) => `${speaker}: ${text}`).join("\n"),
    speaker: call.lines.find((line) => line.role === "customer")?.speaker ?? "",
  }));

/** What goes to the server: the redacted lines and who the customer is in them. The names, plans and countries typed in do not. */
export const requestBody = (calls: readonly LiveCall[]): string =>
  JSON.stringify({
    calls: calls.map((call) => ({ customer: call.lines.find((line) => line.role === "customer")!.speaker, lines: call.lines.map(({ speaker, text }) => ({ speaker, text })) })),
  });

export const resultSchema: z.ZodType<LiveResult> = z.object({
  calls: z.array(
    z.object({
      findings: z.array(z.object({ id: z.string(), kind: z.enum(KINDS), severity: z.enum(SEVERITIES).nullable(), summary: z.string(), quote: z.string(), lines: z.array(z.string()) })),
      dropped: z.number().int().nonnegative(),
    }),
  ),
  themes: z.array(z.object({ name: z.string().min(1), findingIds: z.array(z.string()) })),
  ungrouped: z.array(z.string()),
});

const sessionSchema = z
  .object({
    calls: z.array(
      z.object({
        name: z.string(),
        plan: z.string(),
        country: z.string(),
        lines: z.array(z.object({ id: z.string(), speaker: z.string(), role: z.enum(["interviewer", "customer"]), text: z.string() })),
      }),
    ),
    result: resultSchema,
  })
  .refine((session) => session.calls.length === session.result.calls.length);

export type Session = { calls: LiveCall[]; result: LiveResult };

/** The saved text as a session, or null when it is not one. */
export function parseSession(text: string): Session | null {
  try {
    return sessionSchema.parse(JSON.parse(text));
  } catch {
    // Not what this version saves. The page says so and offers to delete it.
    return null;
  }
}

/** The page's model. Every quote is looked for again here, in the lines this browser holds: what is not found is left out and counted. */
export function liveModel({ calls, result }: Session): DemoModel {
  const customers = calls.map((call, i) => ({ id: `C${i + 1}`, name: call.name, tags: { plan: call.plan, country: call.country } }));
  const findings: DemoFinding[] = [];
  let dropped = 0;
  calls.forEach((call, i) => {
    const checked = verifyFindings(result.calls[i].findings, call.lines);
    dropped += result.calls[i].dropped + checked.dropped.length;
    for (const { id, kind, severity, summary, quote, lines } of checked.kept) findings.push({ id, customerId: customers[i].id, kind, severity, summary: shownSummary(summary), quote, lines });
  });
  const grouping = cleanGrouping(
    { themes: result.themes.map((theme) => ({ name: theme.name, finding_ids: theme.findingIds })) },
    findings.map((f) => f.id),
  );
  return {
    customers,
    countries: Object.fromEntries(calls.filter((call) => call.country).map((call) => [call.country, call.country])),
    findings,
    themes: grouping.themes,
    ungrouped: grouping.missing,
    calls: Object.fromEntries(calls.map((call, i) => [customers[i].id, call.lines])),
    note: LIVE.note(calls.length, dropped),
    label: LIVE.label,
    leftOut: dropped,
  };
}
