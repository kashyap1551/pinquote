import { optionalSetting } from "../config";
import { anthropicClient, anthropicSend } from "./anthropic";
import { createClaudeClient } from "./claude";
import type { GroqClient } from "./groq";
import { DEFAULT_DAILY_CALLS } from "./models";
import { createOpenRouterClient } from "./openrouter";

// Which AI live mode asks (PQ-27). OpenRouter unless the setting AI_PROVIDER says "anthropic". Anything else asks no one.

type Environment = Record<string, string | undefined>;

export type Picked = { name: "openrouter" | "anthropic"; apiKey: string };

/** A string says why no AI can be asked. It names the setting, never its value. */
export function pickProvider(env: Environment): Picked | string {
  const name = optionalSetting("AI_PROVIDER", env) ?? "openrouter";
  if (name !== "openrouter" && name !== "anthropic") return 'AI_PROVIDER must be "openrouter" or "anthropic", so nothing was sent.';
  const setting = name === "anthropic" ? "ANTHROPIC_API_KEY" : "OPENROUTER_API_KEY";
  const apiKey = optionalSetting(setting, env);
  return apiKey ? { name, apiKey } : `${setting} is not set, so nothing was sent.`;
}

export function createProvider({ name, apiKey }: Picked, env: Environment, log: (line: string) => void): Pick<GroqClient, "chat"> {
  if (name === "openrouter") return createOpenRouterClient({ apiKey, onLog: log });
  return createClaudeClient({
    send: anthropicSend(anthropicClient(apiKey)),
    dailyCalls: Number(optionalSetting("AI_DAILY_CALL_CAP", env) ?? DEFAULT_DAILY_CALLS),
    onLog: log,
  });
}
