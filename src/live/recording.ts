import { z } from "zod";
import { LIVE, RECORDING } from "../app/wording";
import { swapRoles, type Marked, type Unit } from "../lib/audio/units";
import { cutPieces, encodeWav, SAMPLE_RATE, secondsOf, toMono } from "../lib/audio/wav";
import { AUDIO_EXTENSIONS, CODE_HEADER, CONSENT_HEADER, MAX_AUDIO_FILE_BYTES, MAX_AUDIO_MINUTES, PIECE_SECONDS, SPEAKERS_PATH, TRANSCRIBE_PATH } from "../lib/live/limits";

// A recording in the browser (PQ-29): checked, decoded, cut into pieces, sent one at a time, and given back as marked sentences.

export { swapRoles };

/** Why a chosen file is not taken, or null. */
export function fileProblem(file: { name: string; size: number }): string | null {
  const extension = file.name.toLowerCase().split(".").pop()!;
  if (!(AUDIO_EXTENSIONS as readonly string[]).includes(extension)) return RECORDING.wrongType;
  return file.size > MAX_AUDIO_FILE_BYTES ? RECORDING.tooBig : null;
}

/** Said to the visitor, word for word. */
export class RecordingProblem extends Error {}

/**
 * WebKit reads the sound of an .mp4 but refuses the same bytes when their label says "qt", as a .mov's does (tried in PQ-63): so the label is
 * changed, in memory only. Null when the file is no such file.
 */
export function relabelled(bytes: ArrayBuffer): ArrayBuffer | null {
  const head = new TextDecoder("latin1").decode(bytes.slice(0, 12));
  if (head.slice(4) !== "ftypqt  ") return null;
  new Uint8Array(bytes).set(new TextEncoder().encode("mp42"), 8);
  return bytes;
}

/** The browser's own decoder, which also brings the sound to the one rate everything here uses. */
export async function decodeRecording(file: Blob): Promise<Int16Array> {
  const decode = (bytes: ArrayBuffer) => new OfflineAudioContext(1, 1, SAMPLE_RATE).decodeAudioData(bytes);
  let buffer: AudioBuffer;
  try {
    buffer = await decode(await file.arrayBuffer()).catch(async (error: unknown) => {
      // The decoder has taken the first bytes away: they are read again.
      const second = relabelled(await file.arrayBuffer());
      if (!second) throw error;
      return decode(second);
    });
  } catch {
    throw new RecordingProblem(RECORDING.unreadable);
  }
  if (buffer.duration > MAX_AUDIO_MINUTES * 60) throw new RecordingProblem(RECORDING.tooLong);
  return toMono(Array.from({ length: buffer.numberOfChannels }, (_, i) => buffer.getChannelData(i)));
}

const role = z.enum(["interviewer", "customer"]);
const heard = z.object({ units: z.array(z.object({ text: z.string(), role: role.optional() })) });
const marked = z.object({ units: z.array(z.object({ text: z.string(), role })) });
const refusal = z.object({ message: z.string() });

/** `signal`: once it is aborted, no further piece is sent. `kept`: what each piece gave, so that a second try goes on where the first one stopped. */
type Sending = { kept?: Unit[][]; code: string; say: (progress: string) => void; fetcher?: typeof fetch; signal?: AbortSignal };

export async function transcribeRecording(samples: Int16Array, { code, say, fetcher = fetch, signal, kept = [] }: Sending): Promise<Marked[]> {
  if (secondsOf(samples.length) > MAX_AUDIO_MINUTES * 60) throw new RecordingProblem(RECORDING.tooLong);

  async function post<T>(path: string, type: string, body: BodyInit, schema: z.ZodType<T>): Promise<T> {
    try {
      signal?.throwIfAborted();
      const response = await fetcher(path, { method: "POST", signal, headers: { "Content-Type": type, [CODE_HEADER]: code, [CONSENT_HEADER]: "yes" }, body });
      const answer: unknown = await response.json();
      if (!response.ok) throw new RecordingProblem(refusal.parse(answer).message);
      return schema.parse(answer);
    } catch (error) {
      // No network, or an answer that is not ours.
      throw error instanceof RecordingProblem ? error : new RecordingProblem(LIVE.unreachable);
    }
  }

  const pieces = cutPieces(samples, PIECE_SECONDS);
  const units: Unit[] = [];
  for (const [i, piece] of pieces.entries()) {
    if (!kept[i]) {
      say(RECORDING.progress(i + 1, pieces.length));
      kept[i] = (await post(TRANSCRIBE_PATH, "audio/wav", encodeWav(piece), heard)).units;
    }
    units.push(...kept[i]);
  }
  if (units.length === 0) throw new RecordingProblem(RECORDING.silent);
  if (units.every((unit): unit is Marked => unit.role !== undefined)) return units;
  say(RECORDING.marking);
  return (await post(SPEAKERS_PATH, "application/json", JSON.stringify({ units: units.map((unit) => unit.text) }), marked)).units;
}
