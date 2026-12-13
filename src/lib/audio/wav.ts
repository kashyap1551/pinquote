// The one audio form this app sends anywhere: 16 kHz, mono, 16-bit PCM in a WAV file. The transcription services work at this rate, and
// any length is cut to fit the host's request limit. Pure code, used by the browser, the server and the scripts.

export const SAMPLE_RATE = 16_000;
const HEADER_BYTES = 44;

export const secondsOf = (samples: number): number => samples / SAMPLE_RATE;

export function encodeWav(samples: Int16Array): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(HEADER_BYTES + samples.length * 2);
  const view = new DataView(bytes.buffer);
  const text = (at: number, value: string) => [...value].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  text(0, "RIFF");
  view.setUint32(4, bytes.length - 8, true);
  text(8, "WAVE");
  text(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // one channel
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, "data");
  view.setUint32(40, samples.length * 2, true);
  samples.forEach((sample, i) => view.setInt16(HEADER_BYTES + i * 2, sample, true));
  return bytes;
}

/** The samples of a WAV file in the one form above, or null. Other chunks a tool may add (such as "LIST") are passed over. */
export function readWav(bytes: Uint8Array): Int16Array | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const word = (at: number) => String.fromCharCode(...bytes.subarray(at, at + 4));
  if (bytes.length < HEADER_BYTES || word(0) !== "RIFF" || word(8) !== "WAVE") return null;
  let format = false;
  for (let at = 12; at + 8 <= bytes.length; ) {
    const size = view.getUint32(at + 4, true);
    const body = at + 8;
    if (body + size > bytes.length) return null;
    if (word(at) === "fmt ") {
      format = size >= 16 && view.getUint16(body, true) === 1 && view.getUint16(body + 2, true) === 1 && view.getUint32(body + 4, true) === SAMPLE_RATE && view.getUint16(body + 14, true) === 16;
    } else if (word(at) === "data") {
      if (!format || size < 2) return null;
      // Copied in one go (WAV is little-endian, as every machine this runs on is).
      return new Int16Array(new Uint8Array(bytes.subarray(body, body + size - (size % 2))).buffer);
    }
    at = body + size + (size % 2);
  }
  return null;
}

/** Sound as the browser decodes it (-1 to 1, one array for each channel) as one channel of 16-bit samples. */
export function toMono(channels: readonly Float32Array[]): Int16Array {
  const out = new Int16Array(channels[0]?.length ?? 0);
  for (let i = 0; i < out.length; i++) {
    let sum = 0;
    for (const channel of channels) sum += channel[i];
    out[i] = Math.round(Math.max(-1, Math.min(1, sum / channels.length)) * 32767);
  }
  return out;
}

/** How far back from a piece's longest end to look for a pause, and the stretch that is weighed. */
const LOOK_BACK = 10 * SAMPLE_RATE;
const WINDOW = SAMPLE_RATE / 5;

/** Cuts long audio into pieces of at most `seconds`, each ending at the quietest moment near that length, so that no word is split. */
export function cutPieces(samples: Int16Array, seconds: number): Int16Array[] {
  const most = Math.floor(seconds * SAMPLE_RATE);
  const pieces: Int16Array[] = [];
  let from = 0;
  while (samples.length - from > most) {
    let best = from + most;
    let quietest = Infinity;
    for (let at = from + most - WINDOW; at > from + Math.max(most - LOOK_BACK, 0); at -= WINDOW / 2) {
      let loud = 0;
      for (let i = at; i < at + WINDOW; i++) loud += Math.abs(samples[i]);
      if (loud < quietest) {
        quietest = loud;
        best = at + WINDOW / 2;
      }
    }
    pieces.push(samples.subarray(from, best));
    from = best;
  }
  pieces.push(samples.subarray(from));
  return pieces;
}
