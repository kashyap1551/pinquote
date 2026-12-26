import { z } from "zod";
import { BUSINESS_PROMPT_HASH, MOMENTS_SYSTEM, momentsUser, PROBLEMS_SYSTEM, problemsUser } from "../ai/businessPrompts";
import type { GroqClient } from "../ai/groq";
import { ELLIPSIS, findQuote, isLongEnough, PART_JOIN, quoteParts, verifyFindings } from "../evidence/verify";
import { shownSummary } from "../insights/summary";
import type { Line } from "../transcript/parse";
import type { Conversation } from "./conversation";
import { hideTeam, memberOf, type Member } from "./team";
import { FIXES, MOMENT_KINDS, SIDE, type Group, type Moment, type Who } from "./types";

// The two AI steps of the business report (PQ-59), and the code that holds their answers to the rules. What is asked of the AI: moments in one
// conversation, then groups of moments. What code decides: whether a quote is real, whose it is, and which id is in which group.

type Chat = Pick<GroqClient, "chat">["chat"];

export const MAX_MOMENT_TOKENS = 12_000;
export const MAX_PROBLEM_TOKENS = 40_000;

const momentSchema = z.object({
  kind: z.enum(MOMENT_KINDS),
  who: z.enum(["customer", "us"]),
  quote: z.string().min(1),
  lines: z.array(z.union([z.string(), z.number()]).transform(String)).min(1),
  summary: z.string().trim().min(1),
  severity: z.enum(["high", "medium", "low"]),
});
export const momentsSchema = z.object({ moments: z.array(momentSchema) });
export type Said = z.infer<typeof momentSchema>;

export const problemsSchema = z.object({
  problems: z.array(z.object({ title: z.string().trim().min(1), fix: z.enum(FIXES), moment_ids: z.array(z.string()), question: z.string().nullish(), fact: z.string().nullish() })),
});

/** The quote check reads the words of the "customer" lines: for our side's words the roles are turned round. */
const seenBy = (lines: readonly Line[], who: Who): Line[] => (who === "customer" ? [...lines] : lines.map((line) => ({ ...line, role: line.role === "customer" ? "interviewer" : "customer" })));

/** Whether a moment's quote stands in the lines it names, on the side it names. */
export const holds = (moment: Pick<Moment, "quote" | "lines" | "who">, lines: readonly Line[]): boolean => verifyFindings([moment], seenBy(lines, moment.who)).kept.length === 1;

/** Longer quotes, and quotes in more parts, are nothing an answer holds: looking for them could take minutes. */
const MAX_QUOTE = 5_000;
const MAX_PARTS = 20;

/** A kept quote as it stands in its conversation now: the conversation's own words, and only the lines that hold them. Null: it doesn't stand there. */
export function standing({ quote, lines, who }: Pick<Moment, "quote" | "lines" | "who">, spoken: readonly Line[]): { quote: string; lines: string[] } | null {
  if (quote.length > MAX_QUOTE || quote.split(ELLIPSIS).length > MAX_PARTS) return null;
  const named = new Set(lines);
  try {
    const parts = quoteParts(seenBy(spoken.filter((line) => named.has(line.id)), who), { quote, lines: [...named] });
    if (!parts.every((part) => isLongEnough(part.quote))) return null;
    return { quote: parts.map((part) => part.quote).join(PART_JOIN), lines: [...new Set(parts.flatMap((part) => part.lines))] };
  } catch {
    // quoteParts throws when it isn't there.
    return null;
  }
}

/** Who of our people said it. A label such as "Speaker 1" names nobody: then it is the conversation's own person who counts. */
export function speakerOf(moment: Pick<Moment, "who" | "lines">, lines: readonly Line[], team: readonly Member[]): { person?: string } {
  const speaker = moment.who === "us" ? lines.find((line) => line.id === moment.lines[0])?.speaker : undefined;
  const person = speaker && memberOf(speaker, team)?.member.name;
  return person ? { person } : {};
}

/** Keeps the moments whose exact words stand in the lines they name, on the side they name, and gives each an id. */
export function checkMoments(said: readonly Said[], conversation: Pick<Conversation, "id" | "lines">, team: readonly Member[]): { moments: Moment[]; dropped: number } {
  const moments: Moment[] = [];
  let dropped = 0;
  for (const moment of said) {
    const side = SIDE[moment.kind];
    const [kept] = side && side !== moment.who ? [] : verifyFindings([moment], seenBy(conversation.lines, moment.who)).kept;
    if (!kept) {
      dropped++;
      continue;
    }
    // The same words twice are one moment.
    if (moments.some((other) => other.kind === moment.kind && other.quote === kept.quote)) continue;
    moments.push({ id: `${conversation.id}-${moments.length + 1}`, conversation: conversation.id, kind: moment.kind, who: moment.who, quote: kept.quote, lines: kept.lines, summary: hideTeam(shownSummary(moment.summary), team), severity: moment.severity, ...speakerOf({ who: moment.who, lines: kept.lines }, conversation.lines, team) });
  }
  return { moments, dropped };
}

export async function readMoments(business: string, conversation: Conversation, team: readonly Member[], chat: Chat): Promise<{ moments: Moment[]; dropped: number }> {
  const { data } = await chat({
    step: `moments-${conversation.id}`,
    promptHash: BUSINESS_PROMPT_HASH,
    system: MOMENTS_SYSTEM,
    user: momentsUser(business, conversation),
    schema: momentsSchema,
    maxCompletionTokens: MAX_MOMENT_TOKENS,
  });
  return checkMoments(data.moments, conversation, team);
}

/** The AI never counts: "seven customers waited" is "customers waited". "Two calls a month" is a fact of the offer, and no count. */
const withoutCounts = (title: string) => {
  const text = title.replace(/\b(?:\d+|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|several|many|most)\s+(?:of\s+(?:\d+|the|our)\s+)?(?=(?:lost\s+|won\s+)?(?:customers|clients|calls|conversations|deals)\b(?!\s+(?:a|per|each|every)\b))/gi, "");
  return text === title ? title : text.charAt(0).toUpperCase() + text.slice(1);
};

/** Each known id in one group only, no empty group, and a fact only when it stands word for word in the description. */
export function checkGroups(answer: z.infer<typeof problemsSchema>, moments: readonly Pick<Moment, "id">[], business: string, team: readonly Member[], names: ReadonlyMap<string, string> = new Map(moments.map((m) => [m.id, m.id]))): Group[] {
  const known = new Set(moments.map((m) => m.id));
  const taken = new Set<string>();
  return answer.problems
    .map(({ title, fix, moment_ids, question, fact }): Group => {
      const momentIds = moment_ids.flatMap((said) => {
        const id = names.get(said.trim()) ?? "";
        if (!known.has(id) || taken.has(id)) return [];
        taken.add(id);
        return [id];
      });
      const found = fact && isLongEnough(fact) ? findQuote(business, fact) : null;
      return { title: hideTeam(withoutCounts(shownSummary(title)), team), fix, momentIds, question: hideTeam(question?.trim() ?? "", team), fact: found ? business.slice(found.start, found.end) : "" };
    })
    .filter((group) => group.momentIds.length > 0);
}

export async function groupMoments(business: string, moments: readonly Moment[], types: ReadonlyMap<string, Conversation["type"]>, team: readonly Member[], chat: Chat): Promise<Group[]> {
  // Without a customer's words or a slip of ours there is nothing to group, and nothing is sent.
  if (moments.every((m) => m.kind === "good_answer")) return [];
  // Short ids for the AI: "M12" rather than an id that holds the conversation's.
  const names = new Map(moments.map((m, i) => [`M${i + 1}`, m.id]));
  const { data } = await chat({
    step: "problems",
    promptHash: BUSINESS_PROMPT_HASH,
    system: PROBLEMS_SYSTEM,
    user: problemsUser(business, moments.map((m, i) => ({ ...m, id: `M${i + 1}`, type: types.get(m.conversation)! }))),
    schema: problemsSchema,
    maxCompletionTokens: MAX_PROBLEM_TOKENS,
  });
  return checkGroups(data, moments, business, team, names);
}
