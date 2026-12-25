import Anthropic from "@anthropic-ai/sdk";
import type { Send } from "./claude";
import { AiError } from "./groq";

// Anthropic's SDK, and the only file on the live path that knows it (PQ-27). Server code and scripts only.
// No message here holds the key or the service's own words, which may repeat what was sent.

export const ANTHROPIC_URL = "https://api.anthropic.com";

/** Grouping the moments of 60 conversations takes longer than any other step (PQ-59). Under the 300 seconds the host allows a request. */
export const LONG_ANSWER_MS = 280_000;

/**
 * What the SDK would otherwise take from the environment is said here: where requests go, how they are signed, and that it logs nothing
 * (its debug log holds whole requests). It tries a busy or failing service (429, 529 and the like) twice more, waiting longer each time.
 */
export const anthropicClient = (apiKey: string, fetcher?: typeof fetch, timeout = 90_000, maxRetries = 2): Anthropic =>
  new Anthropic({ apiKey, authToken: null, baseURL: ANTHROPIC_URL, logLevel: "off", maxRetries, timeout, ...(fetcher ? { fetch: fetcher } : {}) });

function failure(error: unknown): AiError {
  const status = error instanceof Anthropic.APIError ? error.status : undefined;
  if (status === 401 || status === 403) return new AiError("refused", `Anthropic refused the key (status ${status}). Check ANTHROPIC_API_KEY.`);
  if (status === 429 || status === 529) return new AiError("capacity", `Anthropic is busy (status ${status}), also after waiting. Try again later.`);
  if (status !== undefined && status < 500) return new AiError("refused", `Anthropic refused the request (status ${status}).`);
  return new AiError("unavailable", status === undefined ? "Anthropic could not be reached." : `Anthropic answered ${status}.`);
}

/** One request, answered at once. Never a batch: Message Batches keeps what it is sent, so a visitor's calls may not go through it. */
export const anthropicSend =
  (client: Anthropic): Send =>
  async (params) => {
    try {
      return await client.messages.create(params);
    } catch (error) {
      throw failure(error);
    }
  };
