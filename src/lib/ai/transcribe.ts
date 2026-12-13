import { z } from "zod";
import type { Unit } from "../audio/units";
import { sentences } from "../audio/units";
import { SAMPLE_RATE } from "../audio/wav";
import { HEAR_PROMPT_HASH, HEAR_SYSTEM, HEAR_USER, hearAnswerSchema, heardUnits, MAX_HEAR_TOKENS } from "./audioPrompts";
import { AiError, logLine, type CallLog } from "./groq";
import { groqAudioCostUsd, type Transcriber } from "./models";
import { createOpenRouterClient } from "./openrouter";

// One piece of a recording to one transcription service. The piece is held in memory for this one request and is written nowhere.
// No message and no log line here holds a key, or a word of what was said.

export const GROQ_AUDIO_URL = "https://api.groq.com/openai/v1/audio/transcriptions";

/** Tries after the first, for a busy or failing service. */
const RETRIES = 2;
/** Groq's free plan counts requests by the minute, so a long recording can be asked to wait. A longer wait than this stops the run. */
const MAX_WAIT_S = 30;

export type Hearing = { apiKey: string; fetcher?: typeof fetch; sleep?: (ms: number) => Promise<void>; now?: () => number; onLog: (line: string, log: CallLog) => void };

const answer = z.object({ text: z.string() });

async function whisper(piece: Uint8Array<ArrayBuffer>, model: string, options: Hearing): Promise<Unit[]> {
  const fetcher = options.fetcher ?? fetch;
  const sleep = options.sleep ?? ((ms: number) => new Promise((resolve) => setTimeout(resolve, ms)));
  const now = options.now ?? Date.now;
  const seconds = (piece.length - 44) / 2 / SAMPLE_RATE;
  const log: CallLog = { step: "transcribe", promptHash: "none", model, promptTokens: 0, completionTokens: 0, seconds: 0, costUsd: 0, requests: 0, answerSeconds: 0, outcome: "ok" };
  const started = now();
  try {
    for (;;) {
      const form = new FormData();
      form.set("file", new Blob([piece], { type: "audio/wav" }), "piece.wav");
      form.set("model", model);
      form.set("response_format", "json");
      form.set("temperature", "0");
      log.requests++;
      let response: Response | null = null;
      try {
        response = await fetcher(GROQ_AUDIO_URL, { method: "POST", headers: { Authorization: `Bearer ${options.apiKey}` }, body: form, signal: AbortSignal.timeout(90_000) });
      } catch {
        // Tried again below, like a busy answer.
      }
      if (response?.ok) {
        const read = answer.safeParse(await response.json().catch(() => null));
        if (!read.success) throw new AiError("invalid_answer", "Groq's answer could not be read.");
        log.costUsd = groqAudioCostUsd(seconds);
        // Cut over the whole text: the service's own stretches can end in the middle of a sentence.
        return sentences([read.data.text]).map((text) => ({ text }));
      }
      const status = response?.status;
      if (status === 401 || status === 403) throw new AiError("refused", `Groq refused the key (status ${status}). Check GROQ_API_KEY.`);
      if (status !== undefined && status !== 429 && status < 500) throw new AiError("refused", `Groq refused the recording (status ${status}).`);
      const asked = Number(response?.headers.get("retry-after"));
      const wait = Number.isFinite(asked) && asked > 0 ? asked : 2 * log.requests;
      if (log.requests > RETRIES || wait > MAX_WAIT_S) throw new AiError(status === 429 ? "capacity" : "unavailable", status === 429 ? "Groq is busy." : "Groq could not be reached.");
      await sleep(wait * 1000);
    }
  } catch (error) {
    log.outcome = error instanceof AiError ? error.kind : "unavailable";
    throw error;
  } finally {
    log.seconds = log.answerSeconds = (now() - started) / 1000;
    options.onLog(logLine(log), log);
  }
}

/** Through OpenRouter as live mode's other requests go, with the same privacy options (openrouter.ts). */
async function hear(piece: Uint8Array, model: string, options: Hearing): Promise<Unit[]> {
  const client = createOpenRouterClient({ apiKey: options.apiKey, fetcher: options.fetcher, onLog: options.onLog });
  const { data } = await client.chat({
    step: "transcribe",
    promptHash: HEAR_PROMPT_HASH,
    system: HEAR_SYSTEM,
    user: HEAR_USER,
    schema: hearAnswerSchema,
    maxCompletionTokens: MAX_HEAR_TOKENS,
    model,
    audio: { data: Buffer.from(piece).toString("base64"), format: "wav" },
  });
  return heardUnits(data.turns);
}

export const transcribePiece = (piece: Uint8Array<ArrayBuffer>, transcriber: Transcriber, options: Hearing): Promise<Unit[]> =>
  transcriber.provider === "groq" ? whisper(piece, transcriber.model, options) : hear(piece, transcriber.model, options);
