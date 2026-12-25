// The one place that names a model, its limits and its price, so that a swap is a small change.
// The id and the free plan's limits are those Rival Radar read on 2026-12-06 at https://console.groq.com/docs/rate-limits. The account's own
// Limits page is the truth; the pacer also follows the limit headers Groq sends with every answer.

export const MODEL = "openai/gpt-oss-120b";

export const LIMITS = { requestsPerMinute: 30, tokensPerMinute: 8_000, requestsPerDay: 1_000, tokensPerDay: 200_000 } as const;

/** Dollars for a million tokens. Zero: development and Day 0 run on Groq's free plan (docs/PRD.md section 5). */
export const PRICE_PER_MILLION_USD = { prompt: 0, completion: 0 } as const;

export const costUsd = (promptTokens: number, completionTokens: number): number => (promptTokens * PRICE_PER_MILLION_USD.prompt + completionTokens * PRICE_PER_MILLION_USD.completion) / 1_000_000;

/**
 * Dollars for a million tokens, for the live check's estimate before it sends anything. OpenRouter says the real cost with each answer.
 * shortcut: set high from memory and not checked against OpenRouter's pages; set it from the model's page after the owner's first run.
 */
export const OPENROUTER_CEILING_PER_MILLION_USD = { prompt: 1, completion: 2 } as const;

/** As little thinking as the model allows, and none of it sent back (https://console.groq.com/docs/reasoning). Thinking is counted in the answer's tokens. */
export const REASONING = { reasoning_effort: "low", include_reasoning: false } as const;

// Claude (PQ-27), beside the model above.
// Ids, efforts and prices read on 2026-12-11 at https://platform.claude.com/docs/en/about-claude/models/overview and /pricing.

export type ClaudeModel = "claude-haiku-5-5" | "claude-sonnet-5-5" | "claude-sonnet-5-6";
export type Step = "extract" | "group" | "ask" | "spec" | "label" | "moments" | "problems";
export type ProviderName = "openrouter" | "anthropic";
export type StepSetting = { provider: "openrouter"; model: typeof MODEL } | { provider: "anthropic"; model: ClaudeModel };

/**
 * Who answers each AI step (PQ-28), as PQ-27's rematch recommended. Severity is judged inside extraction, in the same request.
 * The setting AI_PROVIDER overrides this table: set to anything, it puts every step back on OpenRouter (provider.ts).
 */
export const STEPS: Record<Step, StepSetting> = {
  extract: { provider: "openrouter", model: MODEL },
  group: { provider: "openrouter", model: MODEL },
  ask: { provider: "openrouter", model: MODEL },
  spec: { provider: "anthropic", model: "claude-haiku-5-5" },
  // Marks who spoke in a recording that Groq wrote down (PQ-29): the fallback only, see TRANSCRIBER.
  label: { provider: "anthropic", model: "claude-haiku-5-5" },
  // The business report (PQ-59): the moments in one conversation, then the problems they make together.
  moments: { provider: "anthropic", model: "claude-haiku-5-5" },
  problems: { provider: "anthropic", model: "claude-haiku-5-5" },
};

/**
 * The model the spec step asks OpenRouter for when the setting SPEC_ZDR is "on" (PQ-43): the same Claude Haiku 5.5, on the endpoints OpenRouter
 * lists as zero data retention (https://openrouter.ai/api/v1/endpoints/zdr, read 2026-12-16: Google and Amazon Bedrock, $0.10 and $0.50 a million).
 */
export const SPEC_ZDR_MODEL = "anthropic/claude-haiku-5.5";

export type ClaudeSetting = { model: ClaudeModel; effort: "low" | "medium" | "high"; maxTokens: number };

/** A Claude request's effort and token limit, by step: used where the table gives the step to Claude, and by the rematch. `maxTokens` covers the model's thinking too. */
export const CLAUDE_LIMITS: Record<Step, Omit<ClaudeSetting, "model">> = {
  extract: { effort: "medium", maxTokens: 8_000 },
  group: { effort: "medium", maxTokens: 8_000 },
  ask: { effort: "low", maxTokens: 4_000 },
  spec: { effort: "medium", maxTokens: 6_000 },
  label: { effort: "low", maxTokens: 8_000 },
  // Chosen on round 1 of the invented company (PQ-59): reading at high effort missed nothing that medium missed; grouping at high took 55
  // seconds for 20 conversations and scored no better.
  moments: { effort: "high", maxTokens: 12_000 },
  problems: { effort: "medium", maxTokens: 40_000 },
};

/** Dollars for a million tokens. Haiku's prices are those for prompts up to 100,000 tokens, and no longer prompt is sent. */
export const CLAUDE_PRICES: Record<ClaudeModel, { input: number; output: number; cacheWrite: number; cacheRead: number }> = {
  "claude-haiku-5-5": { input: 0.1, output: 0.5, cacheWrite: 0.125, cacheRead: 0.01 },
  "claude-sonnet-5-5": { input: 2, output: 10, cacheWrite: 2.5, cacheRead: 0.1 },
  // Read on 2026-12-25 at https://platform.claude.com/docs/en/models/sonnet-5-6/overview.
  "claude-sonnet-5-6": { input: 2, output: 10, cacheWrite: 2.5, cacheRead: 0.1 },
};

export type ClaudeUsage = { input_tokens: number; output_tokens: number; cache_creation_input_tokens?: number | null; cache_read_input_tokens?: number | null };

/** `batch`: through Message Batches, at half the price. */
export function claudeCostUsd(model: ClaudeModel, usage: ClaudeUsage, batch = false): number {
  const price = CLAUDE_PRICES[model];
  const dollars =
    (usage.input_tokens * price.input + usage.output_tokens * price.output + (usage.cache_creation_input_tokens ?? 0) * price.cacheWrite + (usage.cache_read_input_tokens ?? 0) * price.cacheRead) / 1_000_000;
  return batch ? dollars / 2 : dollars;
}

/** A prompt guessed at this size or more is not sent. */
export const MAX_PROMPT_TOKENS = 100_000;
/** Requests to Claude under way at one time, on one server. */
export const MAX_CALLS_AT_ONCE = 2;
/** Requests to Claude in one day, unless the setting AI_DAILY_CALL_CAP says otherwise. A full run of 12 calls takes 13. */
export const DEFAULT_DAILY_CALLS = 200;

// The transcription step (PQ-29): two candidates, compared in Phase B. A candidate whose `labels` names a step only writes the words
// down, and that step then marks who spoke; a candidate without one does both in one request. The setting AI_PROVIDER, the kill switch,
// takes the step to OpenRouter (audio/handler.ts).

export type TranscriberName = "groq-haiku" | "openrouter-voxtral";
export type Transcriber = { provider: "groq"; model: string; labels: "label" } | { provider: "openrouter"; model: string; labels: null };

export const TRANSCRIBERS: Record<TranscriberName, Transcriber> = {
  "groq-haiku": { provider: "groq", model: "whisper-large-v3-turbo", labels: "label" },
  // The one model on OpenRouter that hears audio and keeps nothing: its only endpoint is Mistral's, with zero data retention and no
  // "safety retention" (https://openrouter.ai/api/v1/endpoints/zdr, read 2026-12-13).
  "openrouter-voxtral": { provider: "openrouter", model: "mistralai/voxtral-small-24b-2507", labels: null },
};

// The owner's choice after Phase B (2026-12-13, docs/DECISIONS.md), over the rule's: recordings are the most sensitive data handled here.
// "groq-haiku" is the fallback, taken only by changing this line, never on its own: it is not zero data retention, so the privacy page
// and the upload card must change with it.
export const TRANSCRIBER: TranscriberName = "openrouter-voxtral";

/** Groq bills by the hour of audio, and at least 10 seconds a request (https://console.groq.com/docs/speech-to-text, read 2026-12-13). */
export const GROQ_AUDIO = { usdPerHour: 0.04, minimumSeconds: 10 } as const;
export const groqAudioCostUsd = (seconds: number): number => (Math.max(seconds, GROQ_AUDIO.minimumSeconds) / 3_600) * GROQ_AUDIO.usdPerHour;

/** For the estimate before anything is sent, from OpenRouter's model list, read 2026-12-13. OpenRouter says the real cost with each answer. */
export const VOXTRAL_USD_PER_AUDIO_SECOND = 0.0001;
