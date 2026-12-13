import { optionalSetting } from "../config";
import { anthropicClient, anthropicSend } from "./anthropic";
import { createClaudeClient } from "./claude";
import { AiError, type GroqClient } from "./groq";
import { DEFAULT_DAILY_CALLS, STEPS, type ProviderName, type Step } from "./models";
import { createOpenRouterClient } from "./openrouter";

// Which AI each step of live mode asks: the table in models.ts (PQ-28), unless the setting AI_PROVIDER is there. It is the kill switch:
// set to anything, every step is back on OpenRouter. Any word counts, so that a slip of the hand in a hurry still switches Claude off.

type Environment = Record<string, string | undefined>;
type Client = Pick<GroqClient, "chat">;

export type Picked = Partial<Record<Step, { name: ProviderName; apiKey: string }>>;

export const providerOf = (step: Step, env: Environment): ProviderName => (optionalSetting("AI_PROVIDER", env) ? "openrouter" : STEPS[step].provider);

/** A string says why no AI can be asked. It names the setting, never its value. A step with no key sends nothing to anyone. */
export function pickProvider(steps: readonly Step[], env: Environment): Picked | string {
  const picked: Picked = {};
  for (const step of steps) {
    const name = providerOf(step, env);
    const setting = name === "anthropic" ? "ANTHROPIC_API_KEY" : "OPENROUTER_API_KEY";
    const apiKey = optionalSetting(setting, env);
    if (!apiKey) return `${setting} is not set, so nothing was sent.`;
    picked[step] = { name, apiKey };
  }
  return picked;
}

export function createProvider(picked: Picked, env: Environment, log: (line: string) => void): Client {
  // One client for each provider, so that the requests of one run share its pacing.
  const made: Partial<Record<ProviderName, Client>> = {};
  const build = (name: ProviderName, apiKey: string): Client =>
    name === "openrouter"
      ? createOpenRouterClient({ apiKey, onLog: log })
      : createClaudeClient({ send: anthropicSend(anthropicClient(apiKey)), dailyCalls: Number(optionalSetting("AI_DAILY_CALL_CAP", env) ?? DEFAULT_DAILY_CALLS), onLog: log });
  return {
    chat: async (request) => {
      // "extract-3" is the extraction step's third request.
      const chosen = picked[request.step.split("-")[0] as Step];
      if (!chosen) throw new AiError("refused", `No model is set for the AI step "${request.step}".`);
      return (made[chosen.name] ??= build(chosen.name, chosen.apiKey)).chat(request);
    },
  };
}
