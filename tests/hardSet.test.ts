import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import sample from "@/demo/sample.json";
import { findQuote, isLongEnough } from "@/lib/evidence/verify";
import { rms } from "@/lib/audio/degrade";
import { readWav, SAMPLE_RATE, secondsOf } from "@/lib/audio/wav";
import { ALL_BARS, CONDITIONS, HARD_DIR, HARD_IDS, hardQuotes, hardTurns, quotesFound, readHardKey } from "@/lib/day0/hardSet";

// PQ-42: the answer key for the hard recordings, and how it is counted.

const key = readHardKey();
const customerText = (id: string) => hardTurns(id).filter((t) => t.role === "customer").map((t) => t.text).join("\n");
const interviewerText = (id: string) => hardTurns(id).filter((t) => t.role === "interviewer").map((t) => t.text).join("\n");

describe("the answer key", () => {
  it("has two scripts, each with every turn marked and at least 5 key quotes", () => {
    expect(key.scripts.map((s) => s.id)).toEqual(["S1", "S2"]);
    for (const script of key.scripts) {
      expect(script.keyQuotes.length, script.id).toBeGreaterThanOrEqual(5);
      expect(script.turns.every((t) => t.role === "customer" || t.role === "interviewer"), script.id).toBe(true);
      expect(new Set(script.turns.map((t) => t.role)).size, script.id).toBe(2);
    }
  });

  it("holds every key quote to the customer's words, found by the product's own check, long enough, and in none of the interviewer's", () => {
    for (const id of HARD_IDS) {
      for (const quote of hardQuotes(id)) {
        expect(isLongEnough(quote), quote).toBe(true);
        expect(findQuote(customerText(id), quote), `${id}: ${quote}`).not.toBeNull();
        expect(findQuote(interviewerText(id), quote), `${id} (interviewer): ${quote}`).toBeNull();
      }
    }
  });

  it("keeps S1 the committed sample's script, so that the two cannot drift apart", () => {
    expect(key.scripts[0].turns).toEqual(sample.units.map(({ role, text }) => ({ role, text })));
  });

  it("is plain text with no real person in it", () => {
    expect(readFileSync("fixtures/audio-hard/key.json", "utf8")).not.toMatch(/@|\d{5,}|https?:/);
  });
});

describe("the set", () => {
  it("is two scripts in six conditions, 12 recordings, each with its bar", () => {
    expect(CONDITIONS.map((c) => c.id)).toEqual(["clean-us", "clean-uk", "cafe", "phone", "crosstalk", "quiet"]);
    expect(HARD_IDS).toHaveLength(12);
    expect(new Set(HARD_IDS).size).toBe(12);
    expect(ALL_BARS).toEqual({ speakers: 0.85, quotes: 0.75 });
    const bars = Object.fromEntries(CONDITIONS.map((c) => [c.id, [c.speakers, c.quotes]]));
    expect(bars).toEqual({ "clean-us": [0.9, 0.9], "clean-uk": [0.9, 0.9], cafe: [0.8, 0.7], phone: [0.8, 0.7], quiet: [0.8, 0.7], crosstalk: [0.7, 0.6] });
  });
});

describe("key quotes found", () => {
  const id = "S1-clean-us";
  const heard = hardTurns(id).map(({ text, role }) => ({ text, role }));

  it("counts all of them when the words are right and on the customer's side", () => {
    expect(quotesFound(heard, hardQuotes(id))).toEqual({ found: 6, total: 6 });
  });

  it("does not count a quote with a word wrong, or one given to the interviewer", () => {
    const wrongWord = heard.map((u) => ({ ...u, text: u.text.replace("failed twice", "filled twice") }));
    expect(quotesFound(wrongWord, hardQuotes(id)).found).toBe(5);
    // The customer's sentence marked as the interviewer's: the product reads only the customer's lines.
    const swapped = heard.map((u) => (u.text.startsWith("Send me an email") ? { ...u, role: "interviewer" as const } : u));
    expect(quotesFound(swapped, hardQuotes(id)).found).toBe(5);
  });

  it("is not thrown by capitals, punctuation or a different way of writing the apostrophe", () => {
    const loose = heard.map((u) => ({ ...u, text: u.text.toUpperCase().replace("DON'T", "DON’T").replace(/,/g, "") }));
    expect(quotesFound(loose, hardQuotes(id)).found).toBe(6);
  });
});

// The recordings are made on this computer (npm run recordings -- --hard) and not committed, so this part is skipped where they are not there.
const made = HARD_IDS.every((id) => existsSync(`${HARD_DIR}/${id}.wav`));
describe.skipIf(!made)("the 12 recordings made here", () => {
  const sound = (id: string) => readWav(readFileSync(`${HARD_DIR}/${id}.wav`))!;

  it("are 16 kHz, mono, 16-bit sound of 25 to 90 seconds each", () => {
    for (const id of HARD_IDS) {
      const samples = sound(id);
      expect(samples, id).not.toBeNull();
      expect(secondsOf(samples.length), id).toBeGreaterThanOrEqual(25);
      expect(secondsOf(samples.length), id).toBeLessThanOrEqual(90);
    }
  });

  it("are speech and not silence in the clear ones, and each condition does to the sound what it says", () => {
    for (const script of ["S1", "S2"]) {
      const [clean, uk, cafe, phone, crosstalk, quiet] = CONDITIONS.map((c) => sound(`${script}-${c.id}`));
      expect(rms(clean), `${script} clean-us`).toBeGreaterThan(500);
      expect(rms(uk), `${script} clean-uk`).toBeGreaterThan(500);
      // Noise adds loudness (8 dB under the voices: about 8% more in rms); a phone line takes it away; a quiet customer too.
      expect(rms(cafe)).toBeGreaterThan(rms(clean) * 1.03);
      expect(rms(phone)).toBeLessThan(rms(clean));
      expect(rms(quiet)).toBeLessThan(rms(clean));
      // Crosstalk is shorter than the same call with pauses, by about its overlaps.
      expect(crosstalk.length).toBeLessThan(clean.length - SAMPLE_RATE);
    }
  });
});
