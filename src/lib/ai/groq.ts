import type { z } from "zod";
import { Ledger, tokensOf } from "./ledger";
import { costUsd, MODEL, REASONING } from "./models";
import { createPacer, realClock, type Clock, type Pacer } from "./pacer";

// One way to talk to Groq (https://console.groq.com/docs/api-reference#chat-create): ask for JSON, check it against a schema, try once more
// if it will not do, wait out a "too many requests", write down every token and log one line per call. The idea is Rival Radar's client.
// Server code and scripts only. The key is handed in; no message and no log line here ever holds it, or a word of a transcript.

export const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

/** Who is asked: its name for messages, its address, the setting that holds its key, and what it wants in a request. */
export type Service = { name: string; url: string; keySetting: string; maxTokensField: "max_completion_tokens" | "max_tokens"; params: object; reportsCost: boolean };

const GROQ: Service = { name: "Groq", url: GROQ_URL, keySetting: "GROQ_API_KEY", maxTokensField: "max_completion_tokens", params: REASONING, reportsCost: false };

export type AiErrorKind = "invalid_answer" | "capacity" | "cap" | "refused" | "unavailable";

export class AiError extends Error {
  /** How many requests were sent before it failed, where the client knows (ai/claude.ts). */
  requests?: number;
  constructor(
    readonly kind: AiErrorKind,
    message: string,
  ) {
    super(message);
    this.name = "AiError";
  }
}

export type ChatRequest<T> = {
  /** Names the step in messages and in the log. */
  step: string;
  promptHash: string;
  /** Must ask for JSON and describe its shape. */
  system: string;
  user: string;
  schema: z.ZodType<T>;
  maxCompletionTokens: number;
  /** Another model than the usual one (PQ-29). */
  model?: string;
  /** Sound to go with the user's words, in base64 (https://openrouter.ai/docs/guides/overview/multimodal/audio). */
  audio?: { data: string; format: "wav" };
};

export type CallLog = {
  step: string;
  promptHash: string;
  model: string;
  promptTokens: number;
  completionTokens: number;
  seconds: number;
  costUsd: number;
  requests: number;
  /** Seconds Groq took to answer, without the waiting. */
  answerSeconds: number;
  /** "ok", or why the call ended without an answer. */
  outcome: "ok" | AiErrorKind;
};

export const logLine = (log: CallLog): string =>
  `ai step=${log.step} prompt=${log.promptHash} model=${log.model} tokens=${log.promptTokens}+${log.completionTokens}=${log.promptTokens + log.completionTokens} seconds=${log.seconds.toFixed(1)} cost=${Number.isNaN(log.costUsd) ? "unknown" : `$${log.costUsd.toFixed(4)}`} requests=${log.requests} outcome=${log.outcome}`;

/** What the model sent back for one request, usable or not, so that a run can keep it. */
export type RawAnswer = { step: string; attempt: number; content: string; finishReason: string | null };

/** A generous guess at the size of a text in tokens, used for pacing and the cap before Groq gives the real number. */
export function estimateTokens(text: string): number {
  const other = text.replace(/[\x00-\x7f]/g, "").length;
  return Math.ceil((text.length - other) / 3.5 + other / 1.5) + 20;
}

const MAX_BUSY = 8;
const MAX_FAILURES = 2;
const DEFAULT_RETRY_AFTER_S = 10;
/** A longer wait than this means the day's allowance is used up: stop instead of waiting. */
const MAX_WAIT_MS = 10 * 60_000;

type Body = {
  choices?: { message?: { content?: string | null }; finish_reason?: string }[];
  usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number; cost?: number };
  error?: { message?: string; code?: string; failed_generation?: string };
};

const parseJson = (text: string): { ok: true; value: unknown } | { ok: false } => {
  try {
    return { ok: true, value: JSON.parse(text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "")) };
  } catch {
    return { ok: false };
  }
};

/** The service's own words, shortened, without account ids. They may repeat what was sent, so live mode shows none of them. */
const why = (body: Body) => (body.error?.message ?? "").replace(/org_[A-Za-z0-9]+/g, "org_[hidden]").slice(0, 200);

export function createGroqClient(options: {
  /** Who is asked. Left out: Groq. */
  service?: Service;
  apiKey: string;
  fetcher?: typeof fetch;
  clock?: Clock;
  pacer?: Pacer;
  ledger?: Ledger;
  /** Nothing is sent that could take the ledger past this many tokens. */
  tokenCap?: number;
  onLog?: (line: string, log: CallLog) => void;
  onAnswer?: (answer: RawAnswer) => void;
  /** After every answered request, so that the tokens can be saved at once. */
  onUsage?: () => void;
  onWait?: (message: string) => void;
}) {
  const fetcher = options.fetcher ?? ((input: RequestInfo | URL, init?: RequestInit) => fetch(input, init));
  const clock = options.clock ?? realClock;
  const pacer = options.pacer ?? createPacer({ clock });
  const ledger = options.ledger ?? new Ledger();
  const service = options.service ?? GROQ;

  function count(log: CallLog, promptTokens: number, completionTokens: number) {
    log.promptTokens += promptTokens;
    log.completionTokens += completionTokens;
    ledger.record(log.model, promptTokens, completionTokens);
    options.onUsage?.();
  }

  /** One answered request: checks the cap, waits for room, retries "busy" and broken connections, records tokens. */
  async function send(payload: object, estimate: number, log: CallLog): Promise<{ status: number; body: Body }> {
    let busy = 0;
    let failures = 0;
    for (;;) {
      const used = tokensOf(ledger.total());
      if (options.tokenCap !== undefined && used + estimate > options.tokenCap) {
        throw new AiError("cap", `The token cap would be passed: ${used} of ${options.tokenCap} tokens are used and "${log.step}" could take ${estimate} more. Nothing more was sent.`);
      }
      const reservation = await pacer.acquire(estimate);
      log.requests++;
      let response: Response;
      let body: Body;
      const sentAt = clock.now();
      try {
        response = await fetcher(service.url, {
          method: "POST",
          headers: { Authorization: `Bearer ${options.apiKey}`, "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(90_000),
        });
        body = (await response.json().catch(() => ({}))) as Body;
      } catch (error) {
        // A request that timed out may have been worked on: count the guess, so that the cap stays on the safe side.
        if (error instanceof Error && error.name === "TimeoutError") count(log, estimate, 0);
        if (++failures > MAX_FAILURES) throw new AiError("unavailable", `The AI step "${log.step}" failed: ${service.name} could not be reached.`);
        await clock.sleep(2_000 * failures);
        continue;
      } finally {
        log.answerSeconds += (clock.now() - sentAt) / 1000;
      }
      pacer.observe(response.headers);

      if (response.status === 429) {
        reservation.settle(0);
        const header = Number(response.headers.get("retry-after"));
        const waitMs = Math.ceil((Number.isFinite(header) && header > 0 ? header : DEFAULT_RETRY_AFTER_S) * 1000);
        if (waitMs > MAX_WAIT_MS || ++busy > MAX_BUSY) {
          throw new AiError("capacity", `${service.name}'s limit is used up for now (it asks to wait ${Math.ceil(waitMs / 1000)} seconds). Stopped at "${log.step}". Run it again later.`);
        }
        options.onWait?.(`${service.name} is busy: waiting ${Math.ceil(waitMs / 1000)} seconds.`);
        pacer.block(waitMs);
        continue;
      }
      if (response.status >= 500) {
        if (++failures > MAX_FAILURES) throw new AiError("unavailable", `The AI step "${log.step}" failed: ${service.name} answered ${response.status}.`);
        await clock.sleep(2_000 * failures);
        continue;
      }

      // A service that says what a request cost is believed; no price of ours is guessed for it.
      if (service.reportsCost && typeof body.usage?.cost === "number") log.costUsd = (Number.isNaN(log.costUsd) ? 0 : log.costUsd) + body.usage.cost;
      const prompt = body.usage?.prompt_tokens;
      const completion = body.usage?.completion_tokens;
      if (typeof prompt === "number" && typeof completion === "number") {
        // Whatever the total holds beyond the prompt was generated, thinking included.
        const generated = Math.max(completion, (body.usage?.total_tokens ?? 0) - prompt);
        count(log, prompt, generated);
        reservation.settle(prompt + generated);
      } else if (response.status === 200 || body.error?.code === "json_validate_failed") {
        count(log, estimate, 0);
      } else {
        reservation.settle(0);
      }
      return { status: response.status, body };
    }
  }

  async function converse<T>(request: ChatRequest<T>, log: CallLog): Promise<T> {
    let user = request.user;
    for (let attempt = 1; ; attempt++) {
      const payload = {
        model: log.model,
        messages: [
          { role: "system", content: request.system },
          { role: "user", content: request.audio ? [{ type: "text", text: user }, { type: "input_audio", input_audio: request.audio }] : user },
        ],
        temperature: 0.2,
        [service.maxTokensField]: request.maxCompletionTokens,
        response_format: { type: "json_object" },
        ...service.params,
      };
      const estimate = estimateTokens(request.system) + estimateTokens(user) + request.maxCompletionTokens;
      const { status, body } = await send(payload, estimate, log);

      let problem: string;
      if (status === 200) {
        const choice = body.choices?.[0];
        const content = choice?.message?.content ?? "";
        options.onAnswer?.({ step: request.step, attempt, content, finishReason: choice?.finish_reason ?? null });
        // A list cut off at the token limit can still read as a list, so a cut-off answer is never used.
        if (choice?.finish_reason === "length") {
          problem = "the answer was cut off before its end";
        } else {
          const read = parseJson(content);
          const checked = read.ok ? request.schema.safeParse(read.value) : null;
          if (checked?.success) return checked.data;
          problem = checked
            ? `the JSON had the wrong shape (${checked.error!.issues.slice(0, 5).map((i) => `${i.path.join(".") || "(top)"}: ${i.message}`).join("; ")})`
            : "the answer was not valid JSON";
        }
      } else if (status === 400 && body.error?.code === "json_validate_failed") {
        options.onAnswer?.({ step: request.step, attempt, content: body.error.failed_generation ?? "", finishReason: body.error.code });
        problem = "the answer was not valid JSON";
      } else if (status === 401 || status === 403) {
        throw new AiError("refused", `${service.name} refused the key (status ${status}). Check ${service.keySetting}.`);
      } else {
        throw new AiError("refused", `The AI step "${request.step}" failed: ${service.name} answered ${status}. ${why(body)}`.trim());
      }

      if (attempt >= 2) throw new AiError("invalid_answer", `The AI step "${request.step}" failed: ${problem}, also on the second try.`);
      user = `${request.user}\n\nYour previous answer could not be used: ${problem}. Reply again with only one JSON object in the described shape.`;
    }
  }

  async function chat<T>(request: ChatRequest<T>): Promise<{ data: T; log: CallLog }> {
    const started = clock.now();
    const log: CallLog = { step: request.step, promptHash: request.promptHash, model: request.model ?? MODEL, promptTokens: 0, completionTokens: 0, seconds: 0, costUsd: service.reportsCost ? NaN : 0, requests: 0, answerSeconds: 0, outcome: "ok" };
    try {
      return { data: await converse(request, log), log };
    } catch (error) {
      log.outcome = error instanceof AiError ? error.kind : "unavailable";
      throw error;
    } finally {
      log.seconds = (clock.now() - started) / 1000;
      if (!service.reportsCost) log.costUsd = costUsd(log.promptTokens, log.completionTokens);
      options.onLog?.(logLine(log), log);
    }
  }

  return { chat, ledger };
}

export type GroqClient = ReturnType<typeof createGroqClient>;
