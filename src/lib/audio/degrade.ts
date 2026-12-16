import { SAMPLE_RATE } from "./wav";

// PQ-42: what turns a clear recording into a hard one, in code of our own (ffmpeg is not one of this project's tools). Every function takes the
// one form of sound the rest of the code reads (16 kHz, mono, 16-bit) and gives the same sound for the same seed, so that a test set made twice
// is the same set. Used by scripts/makeRecordings.ts for the set of docs/rounds/PQ-42.md; nothing here is in the site.

/** A small, fast random-number maker (mulberry32): the same seed gives the same numbers, in 0 up to 1. */
export function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clip = (value: number) => Math.max(-32768, Math.min(32767, Math.round(value)));

export function rms(samples: ArrayLike<number>): number {
  if (samples.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < samples.length; i++) sum += samples[i] * samples[i];
  return Math.sqrt(sum / samples.length);
}

/** Flat noise, a little over one tenth of full scale in its loudness. */
export function whiteNoise(length: number, seed: number): Int16Array {
  const next = seeded(seed);
  return Int16Array.from({ length }, () => clip((next() + next() + next() - 1.5) * 8000));
}

/** `samples` made `decibels` louder (negative: quieter). */
export function gain(samples: Int16Array, decibels: number): Int16Array {
  const factor = 10 ** (decibels / 20);
  return Int16Array.from(samples, (value) => clip(value * factor));
}

/**
 * `noise` (looped, or cut, to the length of `speech`) added to it so that the speech is `snrDb` louder than the noise, in rms. Where the sum
 * passes full scale it is cut there, as a recorder would.
 */
export function mixAtSnr(speech: Int16Array, noise: Int16Array, snrDb: number): Int16Array {
  if (noise.length === 0) return speech.slice();
  const looped = Int16Array.from({ length: speech.length }, (_, i) => noise[i % noise.length]);
  const loudness = rms(looped);
  const scale = loudness === 0 ? 0 : rms(speech) / 10 ** (snrDb / 20) / loudness;
  return Int16Array.from(speech, (value, i) => clip(value + looped[i] * scale));
}

/**
 * The murmur of a room of people: several voices, each played backwards (so that no word of it can be understood or mistaken for one of the
 * speakers'), at their own places in the sound, added together. `voices` are sounds of speech; the babble is `length` samples long.
 */
export function babble(voices: readonly Int16Array[], length: number, seed: number): Int16Array {
  const next = seeded(seed);
  const sum = new Float64Array(length);
  for (const voice of voices) {
    if (voice.length === 0) continue;
    const start = Math.floor(next() * voice.length);
    for (let i = 0; i < length; i++) sum[i] += voice[(voice.length - 1 - ((start + i) % voice.length) + voice.length) % voice.length];
  }
  // Cups and chairs: a few soft clicks.
  for (let at = Math.floor(next() * 4000); at < length; at += 3000 + Math.floor(next() * 9000)) for (let i = 0; i < 120 && at + i < length; i++) sum[at + i] += (next() - 0.5) * 6000 * (1 - i / 120);
  return Int16Array.from(sum, clip);
}

/** The sections of a Butterworth filter of even `order`: [b0, b1, b2, a1, a2] each, for a high-pass or a low-pass at `hz`. */
function sections(kind: "low" | "high", hz: number, order: number): number[][] {
  const w = (2 * Math.PI * hz) / SAMPLE_RATE;
  const [cos, sin] = [Math.cos(w), Math.sin(w)];
  return Array.from({ length: order / 2 }, (_, k) => {
    const q = 1 / (2 * Math.sin((Math.PI * (2 * (k + 1) - 1)) / (2 * order)));
    const alpha = sin / (2 * q);
    const a0 = 1 + alpha;
    const b = kind === "low" ? [(1 - cos) / 2, 1 - cos, (1 - cos) / 2] : [(1 + cos) / 2, -(1 + cos), (1 + cos) / 2];
    return [b[0] / a0, b[1] / a0, b[2] / a0, (-2 * cos) / a0, (1 - alpha) / a0];
  });
}

function filtered(samples: Float64Array, cascade: number[][]): Float64Array {
  let current = samples;
  for (const [b0, b1, b2, a1, a2] of cascade) {
    const out = new Float64Array(current.length);
    let [x1, x2, y1, y2] = [0, 0, 0, 0];
    for (let i = 0; i < current.length; i++) {
      const y = b0 * current[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
      [x2, x1, y2, y1] = [x1, current[i], y1, y];
      out[i] = y;
    }
    current = out;
  }
  return current;
}

/**
 * Sound as a telephone line gives it: only about 330 to 3000 Hz is left (steeply: at 240 Hz and at 3700 Hz there is at least 20 dB less than at
 * 1000), a little hiss, and a soft limit on the loud parts. `hiss` is its loudness as a share of the speech's, 0 for none.
 */
export function phoneLine(samples: Int16Array, seed: number, { hiss = 0.02 }: { hiss?: number } = {}): Int16Array {
  const band = filtered(filtered(Float64Array.from(samples), sections("high", 330, 12)), sections("low", 3000, 16));
  const noise = whiteNoise(samples.length, seed);
  const hissScale = hiss * (rms(band) / Math.max(1, rms(noise)));
  return Int16Array.from(band, (value, i) => clip(Math.tanh((value + noise[i] * hissScale) / 24000) * 24000));
}

/**
 * The turns, one after the other, each `gap` seconds after the one before. Every `overlapEvery`-th change of turn instead starts the next
 * turn `overlap` seconds before the last one ends (but never earlier than the middle of the shorter of the two): two people talking at once.
 * `starts` are where each turn begins, in samples.
 */
export function layOut(turns: readonly Int16Array[], { gap, overlap, overlapEvery }: { gap: number; overlap: number; overlapEvery: number }): { samples: Int16Array; starts: number[] } {
  let all: Int16Array = new Int16Array(0);
  const starts: number[] = [];
  turns.forEach((turn, i) => {
    let start = 0;
    if (i > 0) {
      const wanted = Math.round(overlap * SAMPLE_RATE);
      const room = Math.floor(Math.min(turn.length, turns[i - 1].length) / 2);
      start = overlap > 0 && i % overlapEvery === 0 ? all.length - Math.min(wanted, room) : all.length + Math.round(gap * SAMPLE_RATE);
    }
    starts.push(start);
    all = overlay(all, turn, start);
  });
  return { samples: all, starts };
}

/** `top` added to `base` from sample `at` on; the sound is as long as the later end. */
export function overlay(base: Int16Array, top: Int16Array, at: number): Int16Array {
  const out = new Int16Array(Math.max(base.length, at + top.length));
  out.set(base);
  for (let i = 0; i < top.length; i++) out[at + i] = clip(out[at + i] + top[i]);
  return out;
}

/** Sound at one rate (-1 to 1, as the voice model gives it) as 16-bit sound at another, by a low-pass and then straight lines between samples. */
export function resample(samples: Float32Array, from: number, to: number): Int16Array {
  // Below half the new rate first, so that nothing folds back as a hiss.
  const cutoff = Math.min(from, to) / 2 - 200;
  const low = from > to ? filtered(Float64Array.from(samples), sections("low", cutoff, 8)) : Float64Array.from(samples);
  const length = Math.round((samples.length * to) / from);
  return Int16Array.from({ length }, (_, i) => {
    const at = (i * from) / to;
    const [lower, frac] = [Math.floor(at), at - Math.floor(at)];
    return clip(32767 * ((low[lower] ?? 0) * (1 - frac) + (low[lower + 1] ?? low[lower] ?? 0) * frac));
  });
}
