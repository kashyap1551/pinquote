import { describe, expect, it } from "vitest";
import { SAMPLE_RATE } from "@/lib/audio/wav";
import { babble, gain, layOut, mixAtSnr, overlay, phoneLine, resample, rms, seeded, whiteNoise } from "@/lib/audio/degrade";

// PQ-42: the noise that makes a clear recording into a hard one. Each function is held to what it promises, and to giving the same sound for
// the same seed, so that a test set made twice is the same set.

const sine = (hz: number, seconds = 1, amplitude = 8000) => Int16Array.from({ length: Math.round(SAMPLE_RATE * seconds) }, (_, i) => Math.round(amplitude * Math.sin((2 * Math.PI * hz * i) / SAMPLE_RATE)));
const db = (a: number, b: number) => 20 * Math.log10(a / b);

describe("the same seed gives the same sound", () => {
  it("for noise, babble and a phone line", () => {
    expect(whiteNoise(2000, 7)).toEqual(whiteNoise(2000, 7));
    expect(whiteNoise(2000, 7)).not.toEqual(whiteNoise(2000, 8));
    const voices = [sine(200, 2), sine(310, 2)];
    expect(babble(voices, 4000, 3)).toEqual(babble(voices, 4000, 3));
    expect(phoneLine(sine(1000), 5)).toEqual(phoneLine(sine(1000), 5));
    const [first, second] = [seeded(1), seeded(1)];
    const run = (next: () => number) => [next(), next(), next()];
    expect(run(first)).toEqual(run(second));
    expect(new Set(run(seeded(1))).size).toBe(3);
  });
});

describe("noise at a signal-to-noise ratio", () => {
  it("measures within 1 dB of the ratio asked for, whatever the noise is", () => {
    const speech = sine(500, 3, 6000);
    for (const wanted of [20, 10, 5]) {
      for (const noise of [whiteNoise(SAMPLE_RATE * 3, 1), babble([sine(220, 4), sine(330, 4), sine(440, 4)], SAMPLE_RATE * 3, 2)]) {
        const mixed = mixAtSnr(speech, noise, wanted);
        const added = Int16Array.from(mixed, (value, i) => value - speech[i]);
        expect(Math.abs(db(rms(speech), rms(added)) - wanted)).toBeLessThan(1);
      }
    }
  });

  it("loops a short noise to the length of the speech", () => {
    expect(mixAtSnr(sine(500, 2), whiteNoise(1000, 1), 10)).toHaveLength(SAMPLE_RATE * 2);
  });
});

describe("a phone line", () => {
  it("lets 1000 Hz through and leaves at least 20 dB less at 240 Hz and at 3700 Hz", () => {
    // Without the hiss, which is not a matter of the band.
    const through = (hz: number) => rms(phoneLine(sine(hz), 1, { hiss: 0 }).subarray(SAMPLE_RATE / 4));
    const middle = through(1000);
    expect(middle / rms(sine(1000))).toBeGreaterThan(0.7);
    expect(db(middle, through(240))).toBeGreaterThan(20);
    expect(db(middle, through(3700))).toBeGreaterThan(20);
    expect(db(middle, through(6000))).toBeGreaterThan(30);
  });
});

describe("a quiet speaker", () => {
  it("is the number of dB lower, within 0.5", () => {
    const loud = sine(600, 1, 9000);
    for (const lower of [6, 12, 18]) expect(Math.abs(db(rms(loud), rms(gain(loud, -lower))) - lower)).toBeLessThan(0.5);
  });
});

describe("crosstalk", () => {
  it("lays the turns out with an overlap where asked, and is no shorter than the sum less the overlaps", () => {
    const a = sine(300, 4);
    const b = sine(450, 4);
    const out = layOut([a, b, a], { gap: 0.4, overlap: 1.2, overlapEvery: 1 });
    expect(out.samples.length).toBe(a.length + b.length + a.length - 2 * Math.round(1.2 * SAMPLE_RATE));
    expect(out.starts[1]).toBe(a.length - Math.round(1.2 * SAMPLE_RATE));
    // Where the two speak together there is more than either alone.
    const at = out.starts[1] + SAMPLE_RATE / 2;
    expect(rms(out.samples.subarray(at, at + 800))).toBeGreaterThan(rms(a.subarray(0, 800)) * 1.1);
  });

  it("with no overlap leaves the pause the gap says", () => {
    const out = layOut([sine(300, 1), sine(450, 1)], { gap: 0.4, overlap: 0, overlapEvery: 1 });
    expect(out.samples).toHaveLength(2 * SAMPLE_RATE + Math.round(0.4 * SAMPLE_RATE));
    expect(out.starts[1]).toBe(SAMPLE_RATE + Math.round(0.4 * SAMPLE_RATE));
  });

  it("overlays one sound on another, longer one to its end", () => {
    expect(overlay(new Int16Array(10), new Int16Array(10).fill(5), 7)).toEqual(Int16Array.from([...Array(7).fill(0), ...Array(10).fill(5)]));
  });
});

describe("resampling", () => {
  it("brings 24 kHz to 16 kHz without changing a tone's pitch or length", () => {
    const tone = Float32Array.from({ length: 24000 }, (_, i) => 0.5 * Math.sin((2 * Math.PI * 1000 * i) / 24000));
    const out = resample(tone, 24000, 16000);
    expect(out).toHaveLength(16000);
    expect(rms(out)).toBeGreaterThan(0.9 * 0.5 * 32767 * Math.SQRT1_2);
    // Zero crossings: 2000 a second for 1000 Hz.
    let crossings = 0;
    for (let i = 1; i < out.length; i++) if (out[i - 1] < 0 !== out[i] < 0) crossings++;
    expect(Math.abs(crossings - 2000)).toBeLessThan(10);
  });
});
