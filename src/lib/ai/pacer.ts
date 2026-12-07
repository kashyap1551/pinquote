import { LIMITS } from "./models";

// Keeps the model under its requests and tokens per minute, with a sliding window of one minute. It also listens to Groq: the
// "tokens left" headers of each answer (they are per minute) and the "retry-after" of a 429. Ported from Rival Radar's pacer.

export type Clock = { now: () => number; sleep: (ms: number) => Promise<void> };

export const realClock: Clock = {
  now: () => Date.now(),
  sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
};

export class RequestTooLargeError extends Error {
  constructor(tokens: number, limit: number) {
    super(`One request could take ${tokens} tokens, more than the ${limit} a minute allowed. It was not sent.`);
    this.name = "RequestTooLargeError";
  }
}

/** "2m59.56s", "7.66s", "120ms" → milliseconds. Null when it cannot be read. */
export function parseDuration(text: string | null): number | null {
  if (!text) return null;
  const parts = [...text.trim().matchAll(/(\d+(?:\.\d+)?)(ms|h|m|s)/g)];
  if (parts.length === 0 || parts.map((p) => p[0]).join("") !== text.trim()) return null;
  const size = { ms: 1, s: 1000, m: 60_000, h: 3_600_000 } as const;
  return Math.ceil(parts.reduce((sum, [, number, unit]) => sum + Number(number) * size[unit as keyof typeof size], 0));
}

const WINDOW_MS = 60_000;

export function createPacer(options: { clock?: Clock; limits?: { requestsPerMinute: number; tokensPerMinute: number } } = {}) {
  const clock = options.clock ?? realClock;
  const limits = options.limits ?? LIMITS;
  let events: { at: number; tokens: number }[] = [];
  let blockedUntil = 0;
  let server: { remainingTokens: number; resetAt: number } | null = null;

  /** The time before which a request of this size must not go out; 0 when it may go now. */
  function earliest(tokens: number): number {
    const now = clock.now();
    events = events.filter((e) => e.at + WINDOW_MS > now);
    if (blockedUntil > now) return blockedUntil;
    if (events.length >= limits.requestsPerMinute) return events[events.length - limits.requestsPerMinute].at + WINDOW_MS;
    let used = events.reduce((sum, e) => sum + e.tokens, 0);
    if (used + tokens > limits.tokensPerMinute) {
      for (const event of events) {
        used -= event.tokens;
        if (used + tokens <= limits.tokensPerMinute) return event.at + WINDOW_MS;
      }
    }
    if (server && server.resetAt > now && tokens > server.remainingTokens) return server.resetAt;
    return 0;
  }

  /** Waits for room. Call `settle` with what the request really used. Requests are made one after another. */
  async function acquire(tokens: number): Promise<{ settle: (actual: number) => void }> {
    if (tokens > limits.tokensPerMinute) throw new RequestTooLargeError(tokens, limits.tokensPerMinute);
    for (let until = earliest(tokens); until > 0; until = earliest(tokens)) await clock.sleep(Math.max(until - clock.now(), 1));
    const event = { at: clock.now(), tokens };
    events.push(event);
    return { settle: (actual) => void (event.tokens = Math.max(0, actual)) };
  }

  function block(ms: number): void {
    blockedUntil = Math.max(blockedUntil, clock.now() + ms);
  }

  function observe(headers: Headers): void {
    const remaining = headers.get("x-ratelimit-remaining-tokens");
    const reset = parseDuration(headers.get("x-ratelimit-reset-tokens"));
    if (remaining === null || reset === null || !Number.isFinite(Number(remaining))) return;
    server = { remainingTokens: Number(remaining), resetAt: clock.now() + reset };
  }

  return { acquire, block, observe };
}

export type Pacer = ReturnType<typeof createPacer>;
