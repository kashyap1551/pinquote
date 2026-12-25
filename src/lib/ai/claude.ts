import { z } from "zod";
import { AiError, estimateTokens, logLine, type CallLog, type ChatRequest } from "./groq";
import { claudeCostUsd, CLAUDE_LIMITS, DEFAULT_DAILY_CALLS, MAX_CALLS_AT_ONCE, MAX_PROMPT_TOKENS, STEPS, type ClaudeSetting, type ClaudeUsage, type Step } from "./models";

// Claude behind the same `chat` the other provider has (PQ-27): the request's shape, the answer's check and the limits on spending.
// What sends it is handed in, so that no test goes near the network. The sender retries a busy service (429, 529) itself.
// No message and no log line here holds a key or a word of what was sent.

export type ClaudeParams = {
  model: ClaudeSetting["model"];
  max_tokens: number;
  system: { type: "text"; text: string; cache_control: { type: "ephemeral" } }[];
  messages: { role: "user"; content: string }[];
  output_config: { effort: ClaudeSetting["effort"]; format: { type: "json_schema"; schema: Record<string, unknown> } };
};

export type ClaudeReply = { content: readonly { type: string; text?: string }[]; stop_reason: string | null; usage: ClaudeUsage };

export type Send = (params: ClaudeParams) => Promise<ClaudeReply>;

/** What structured outputs refuse in a schema (https://platform.claude.com/docs/en/build-with-claude/structured-outputs). zod checks all of it again on the answer. */
const REFUSED = new Set(["$schema", "minLength", "maxLength", "minimum", "maximum", "exclusiveMinimum", "exclusiveMaximum", "multipleOf", "maxItems", "pattern", "default"]);

function strict(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(strict);
  if (node === null || typeof node !== "object") return node;
  const out = Object.fromEntries(
    Object.entries(node)
      .filter(([key, value]) => !REFUSED.has(key) && !(key === "minItems" && (value as number) > 1))
      // The names under "properties" are the answer's own, not keywords.
      .map(([key, value]) => [key, key === "properties" ? Object.fromEntries(Object.entries(value as object).map(([name, inner]) => [name, strict(inner)])) : strict(value)]),
  );
  return out.type === "object" ? { ...out, additionalProperties: false } : out;
}

export const answerShape = (schema: z.ZodType): Record<string, unknown> => strict(z.toJSONSchema(schema, { io: "input" })) as Record<string, unknown>;

/** No temperature: these models refuse one that is not their own. The instructions are marked to be cached, the calls after them are not. */
export const claudeParams = (setting: ClaudeSetting, system: string, user: string, schema: z.ZodType): ClaudeParams => ({
  model: setting.model,
  max_tokens: setting.maxTokens,
  system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
  messages: [{ role: "user", content: user }],
  output_config: { effort: setting.effort, format: { type: "json_schema", schema: answerShape(schema) } },
});

/** The answer, checked. A string says why it cannot be used. */
export function readReply<T>(reply: ClaudeReply, schema: z.ZodType<T>): { data: T } | string {
  // A list cut off at the token limit can still read as a list, so a cut-off answer is never used.
  if (reply.stop_reason === "max_tokens") return "the answer was cut off before its end";
  const text = reply.content.map((block) => (block.type === "text" ? (block.text ?? "") : "")).join("");
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return "the answer was not valid JSON";
  }
  const checked = schema.safeParse(value);
  return checked.success ? { data: checked.data } : "the JSON had the wrong shape";
}

/** The prompt's size, guessed high: these models count more tokens for a text than the guess was made for. */
export const promptSize = (system: string, user: string): number => Math.ceil((estimateTokens(system) + estimateTokens(user)) * 1.35);

/** Lets `max` tasks run at once; the rest wait their turn. */
export function createLimiter(max: number) {
  let running = 0;
  const waiting: (() => void)[] = [];
  return async function limit<T>(task: () => Promise<T>): Promise<T> {
    if (running < max) running++;
    else await new Promise<void>((resolve) => waiting.push(resolve));
    try {
      return await task();
    } finally {
      // The place is handed to the next in line, or freed.
      const next = waiting.shift();
      if (next) next();
      else running--;
    }
  };
}

export type Calls = { day: string; calls: number };

/** shortcut: both are held in this server's memory, so each server instance has its own; keep them in one store once the site has traffic. */
const sharedLimit = createLimiter(MAX_CALLS_AT_ONCE);
const today: Calls = { day: "", calls: 0 };

export function createClaudeClient(options: {
  send: Send;
  /** Requests allowed in one day. Not a number: none. */
  dailyCalls?: number;
  counter?: Calls;
  limit?: ReturnType<typeof createLimiter>;
  /** Other models and efforts than the table's: for a comparison (PQ-59). */
  settings?: Partial<Record<Step, ClaudeSetting>>;
  now?: () => number;
  onLog?: (line: string, log: CallLog) => void;
}) {
  const counter = options.counter ?? today;
  const limit = options.limit ?? sharedLimit;
  const now = options.now ?? Date.now;
  const cap = options.dailyCalls ?? DEFAULT_DAILY_CALLS;

  function takeCall(step: string) {
    const day = new Date(now()).toISOString().slice(0, 10);
    if (counter.day !== day) Object.assign(counter, { day, calls: 0 });
    if (!(counter.calls < cap)) throw new AiError("cap", `Today's cap on AI calls is used up. Stopped at "${step}".`);
    counter.calls++;
  }

  async function chat<T>(request: ChatRequest<T>): Promise<{ data: T; log: CallLog }> {
    // "extract-3" is the extraction step's third request.
    const step = request.step.split("-")[0] as Step;
    const entry = STEPS[step];
    const setting: ClaudeSetting | undefined = options.settings?.[step] ?? (entry?.provider === "anthropic" ? { model: entry.model, ...CLAUDE_LIMITS[step] } : undefined);
    const started = now();
    const log: CallLog = { step: request.step, promptHash: request.promptHash, model: setting?.model ?? "none", promptTokens: 0, completionTokens: 0, seconds: 0, costUsd: 0, requests: 0, answerSeconds: 0, outcome: "ok" };
    try {
      if (!setting) throw new AiError("refused", `No Claude model is set for the AI step "${request.step}".`);
      if (promptSize(request.system, request.user) >= MAX_PROMPT_TOKENS) throw new AiError("refused", `The AI step "${request.step}" was not sent: its prompt is too long.`);
      let user = request.user;
      for (let attempt = 1; ; attempt++) {
        const params = claudeParams(setting, request.system, user, request.schema);
        const reply = await limit(async () => {
          takeCall(request.step);
          log.requests++;
          const sentAt = now();
          try {
            return await options.send(params);
          } finally {
            log.answerSeconds += (now() - sentAt) / 1000;
          }
        });
        const { usage } = reply;
        log.promptTokens += usage.input_tokens + (usage.cache_creation_input_tokens ?? 0) + (usage.cache_read_input_tokens ?? 0);
        log.completionTokens += usage.output_tokens;
        log.costUsd += claudeCostUsd(setting.model, usage);
        if (reply.stop_reason === "refusal") throw new AiError("refused", `The AI step "${request.step}" failed: the model declined to answer.`);
        const read = readReply(reply, request.schema);
        if (typeof read !== "string") return { data: read.data, log };
        if (attempt >= 2) throw new AiError("invalid_answer", `The AI step "${request.step}" failed: ${read}, also on the second try.`);
        user = `${request.user}\n\nYour previous answer could not be used: ${read}. Reply again with only one JSON object in the described shape.`;
      }
    } catch (error) {
      const failure = error instanceof AiError ? error : new AiError("unavailable", `The AI step "${request.step}" failed: the service did not answer.`);
      log.outcome = failure.kind;
      failure.requests = log.requests;
      throw failure;
    } finally {
      log.seconds = (now() - started) / 1000;
      options.onLog?.(logLine(log), log);
    }
  }

  return { chat };
}
