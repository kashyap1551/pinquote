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
