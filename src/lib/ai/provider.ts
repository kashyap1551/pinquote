import { optionalSetting, specZdrIsOn } from "../config";
import { anthropicClient, anthropicSend, LONG_ANSWER_MS } from "./anthropic";
import { createClaudeClient } from "./claude";
import { AiError, type GroqClient } from "./groq";
import { DEFAULT_DAILY_CALLS, SPEC_ZDR_MODEL, STEPS, type ProviderName, type Step } from "./models";
import { createOpenRouterClient } from "./openrouter";

// Which AI each step of live mode asks: the table in models.ts (PQ-28), unless the setting AI_PROVIDER is there. It is the kill switch:
// set to anything, every step is back on OpenRouter. Any word counts, so that a slip of the hand in a hurry still switches Claude off.

type Environment = Record<string, string | undefined>;
type Client = Pick<GroqClient, "chat">;

export type Picked = Partial<Record<Step, { name: ProviderName; apiKey: string }>>;

/**
 * PQ-43: the setting SPEC_ZDR, off unless it is exactly "on". On, the spec step goes through OpenRouter to Claude Haiku 5.5 (SPEC_ZDR_MODEL),
 * whose requests carry `zdr: true` like every OpenRouter request of the site, instead of to Anthropic. It never falls back to Anthropic: if no
 * zero-data-retention endpoint answers, the draft fails. It moves no other step. The site's privacy words must say so before it is switched on.
 */
export const specZdr = (env: Environment): boolean => specZdrIsOn(env);

export const providerOf = (step: Step, env: Environment): ProviderName => (optionalSetting("AI_PROVIDER", env) || (step === "spec" && specZdr(env)) ? "openrouter" : STEPS[step].provider);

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
      : createClaudeClient({ send: anthropicSend(picked.problems ? anthropicClient(apiKey, undefined, LONG_ANSWER_MS) : anthropicClient(apiKey)), dailyCalls: Number(optionalSetting("AI_DAILY_CALL_CAP", env) ?? DEFAULT_DAILY_CALLS), onLog: log });
  return {
    chat: async (request) => {
      // "extract-3" is the extraction step's third request.
      const chosen = picked[request.step.split("-")[0] as Step];
      if (!chosen) throw new AiError("refused", `No model is set for the AI step "${request.step}".`);
      const client = (made[chosen.name] ??= build(chosen.name, chosen.apiKey));
      // The spec draft on OpenRouter with SPEC_ZDR on asks for Claude, not for the model the other steps use.
      return client.chat(chosen.name === "openrouter" && request.step.split("-")[0] === "spec" && specZdr(env) ? { ...request, model: SPEC_ZDR_MODEL } : request);
    },
  };
}
