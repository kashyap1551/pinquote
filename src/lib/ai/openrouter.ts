import { createGroqClient, type Service } from "./groq";
import { createPacer } from "./pacer";

// Live mode's only way to an AI (the reviewer, 2026-12-08, from PRD 4): OpenRouter, and every request carries these provider options, so that
// no provider that keeps or trains on what it is sent may answer. https://openrouter.ai/docs/features/provider-routing
// The request's shape has not met the real service yet: the owner's live check on the invented calls does that, before live mode is switched on.

export const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

export const PROVIDER = { data_collection: "deny", zdr: true } as const;

const OPENROUTER: Service = {
  name: "OpenRouter",
  url: OPENROUTER_URL,
  keySetting: "OPENROUTER_API_KEY",
  maxTokensField: "max_tokens",
  // As little thinking as the model allows, none of it sent back, and the price of each request told to us.
  params: { provider: PROVIDER, reasoning: { effort: "low", exclude: true }, usage: { include: true } },
  reportsCost: true,
};

export function createOpenRouterClient(options: Omit<Parameters<typeof createGroqClient>[0], "service" | "pacer">) {
  // OpenRouter says itself when to wait, so no limit of ours paces it: the daily cap and the key's credit limit bound the spending.
  const pacer = createPacer({ clock: options.clock, limits: { requestsPerMinute: 1_000, tokensPerMinute: 10_000_000 } });
  return createGroqClient({ ...options, service: OPENROUTER, pacer });
}
