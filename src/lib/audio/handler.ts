import { z } from "zod";
import { LABEL_PROMPT_HASH, LABEL_SYSTEM, labelAnswerSchema, labelUser } from "../ai/audioPrompts";
import { CLAUDE_LIMITS, TRANSCRIBER, TRANSCRIBERS, type TranscriberName } from "../ai/models";
import { transcribePiece } from "../ai/transcribe";
import { optionalSetting } from "../config";
import { aiFailed, answer, DEFAULT_DAILY_CAP, door, readBody, refuse, takeRun, type Counter, type Deps } from "../live/handler";
import { AUDIO_MINUTES_PER_RUN, CONSENT_HEADER, MAX_PIECE_BYTES, MAX_UNITS } from "../live/limits";
import { MAX_CHARACTERS, MIN_TURNS, REFUSALS } from "../transcript/gate";
import { redactText } from "../transcript/redact";
import { markTurns } from "./units";
import { readWav, secondsOf } from "./wav";

// A recording's two routes, through live mode's door (PQ-29). One takes a piece of the sound and gives back its sentences; the other
// takes all the sentences and marks who spoke. Nothing is kept: the sound is in memory for one request and is written nowhere.

export type AudioCounter = { day: string; seconds: number };

export type AudioDeps = Deps & {
  /** What the transcription is sent with. */
  send?: typeof fetch;
  audio?: AudioCounter;
  /** Which candidate, for the comparison of Phase B. Left out: the table and the kill switch decide. */
  transcriber?: TranscriberName;
};

export const transcriberFor = (env: Record<string, string | undefined>): TranscriberName => (optionalSetting("AI_PROVIDER", env) ? "openrouter-voxtral" : TRANSCRIBER);

/** shortcut: both are counted in this server's memory, like live mode's runs; keep them in one store once the site has traffic. */
const heard: AudioCounter = { day: "", seconds: 0 };
const marked: Counter = { day: "", runs: 0 };

/** Counts a piece's seconds against today's, or says there are not that many left. A cap that cannot be read allows nothing. */
function takeAudio(env: Record<string, string | undefined>, counter: AudioCounter, seconds: number, now: Date): boolean {
  const cap = Number(optionalSetting("LIVE_DAILY_CAP", env) ?? DEFAULT_DAILY_CAP) * AUDIO_MINUTES_PER_RUN * 60;
  const today = now.toISOString().slice(0, 10);
  if (counter.day !== today) Object.assign(counter, { day: today, seconds: 0 });
  if (!(counter.seconds + seconds <= cap)) return false;
  counter.seconds += seconds;
  return true;
}

export async function handleTranscribe(request: Request, deps: AudioDeps = {}): Promise<Response> {
  const env = deps.env ?? process.env;
  const transcriber = TRANSCRIBERS[deps.transcriber ?? transcriberFor(env)];
  // The key of the step that comes after is asked for now, so that no sound is sent for a transcript that could not be finished.
  const open = door(request, deps, transcriber.labels ? [transcriber.labels] : []);
  if (open instanceof Response) return open;
  const setting = transcriber.provider === "groq" ? "GROQ_API_KEY" : "OPENROUTER_API_KEY";
  const apiKey = optionalSetting(setting, open.env);
  if (!apiKey) {
    open.log(`${setting} is not set, so nothing was sent.`);
    return refuse(503, "not_set_up");
  }
  if (request.headers.get(CONSENT_HEADER) !== "yes") return refuse(400, "consent");

  // Refused by its stated length before it is read, and again by its real one.
  if (Number(request.headers.get("content-length")) > MAX_PIECE_BYTES) return refuse(413, "audio");
  const piece = new Uint8Array(await request.arrayBuffer());
  if (piece.length > MAX_PIECE_BYTES) return refuse(413, "audio");
  const samples = readWav(piece);
  if (!samples) return refuse(400, "audio");
  if (!takeAudio(open.env, deps.audio ?? heard, secondsOf(samples.length), deps.now?.() ?? new Date())) return refuse(429, "daily_cap");

  try {
    const units = await transcribePiece(piece, transcriber, { apiKey, fetcher: deps.send, onLog: (line) => open.log(line) });
    return answer(200, { units });
  } catch (error) {
    return aiFailed(open.log, error);
  }
}

const MAX_BODY_CHARACTERS = 1_000_000;
const bodySchema = z.object({ units: z.array(z.string().min(1).max(MAX_CHARACTERS)).min(1).max(MAX_UNITS) });

export async function handleSpeakers(request: Request, deps: AudioDeps = {}): Promise<Response> {
  const open = door(request, deps, ["label"]);
  if (open instanceof Response) return open;
  if (request.headers.get(CONSENT_HEADER) !== "yes") return refuse(400, "consent");

  const body = await readBody(request, MAX_BODY_CHARACTERS, bodySchema);
  if (typeof body === "number") return refuse(body, "limits");
  // Emails and phone numbers that were written down are taken out before the words go on.
  const texts = body.data.units.map((text) => redactText(text).text);
  // What the input gate would refuse later is refused now, before tokens are spent on it.
  if (texts.join("\n").length > MAX_CHARACTERS) return refuse(400, "gate", { message: REFUSALS.too_long });
  if (texts.length < MIN_TURNS) return refuse(400, "gate", { message: REFUSALS.too_few_turns });
  if (!takeRun(open.env, deps.counter ?? marked, deps.now?.() ?? new Date())) return refuse(429, "daily_cap");

  try {
    const { data } = await open.provider().chat({
      step: "label",
      promptHash: LABEL_PROMPT_HASH,
      system: LABEL_SYSTEM,
      user: labelUser(texts),
      schema: labelAnswerSchema,
      maxCompletionTokens: CLAUDE_LIMITS.label.maxTokens,
    });
    const units = markTurns(texts, data.turns);
    if (!units) throw new Error("no turn");
    return answer(200, { units });
  } catch (error) {
    return aiFailed(open.log, error);
  }
}
