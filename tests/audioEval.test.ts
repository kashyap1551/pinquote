import { describe, expect, it, vi } from "vitest";
import { OPENROUTER_URL } from "@/lib/ai/openrouter";
import { GROQ_AUDIO_URL } from "@/lib/ai/transcribe";
import { encodeWav, SAMPLE_RATE } from "@/lib/audio/wav";
import { AUDIO_MAX_USD, audioEval, compare, guard, RECORDED, turnsOf, words, type AudioEval } from "@/lib/day0/audioEval";
import { audioStandIn } from "./fixtures/audioStandIn";

// The comparison of the two transcription candidates (PQ-29): how words and speakers are counted, the limit on spending, and the whole
// run against stand-ins.

const said = [
  { text: "How does it go?", role: "interviewer" },
  { text: "It doesn't work.", role: "customer" },
] as const;

describe("counting", () => {
  it("compares words without capitals or punctuation", () => {
    expect(words("It doesn’t WORK, at 4 p.m.!")).toEqual(["it", "doesnt", "work", "at", "4", "p", "m"]);
    expect(compare(said, [...said])).toEqual({ words: 7, accuracy: 1, speakers: 1 });
  });

  it("counts a changed, a missing and an added word against accuracy, and speakers over the words heard", () => {
    // "go" changed, "work" missing, "now" added: 3 of 7.
    const heard = [
      { text: "How does it flow?", role: "interviewer" as const },
      { text: "It doesn't, now.", role: "interviewer" as const },
    ];
    const result = compare(said, heard);
    expect(result.accuracy).toBeCloseTo(1 - 2 / 7);
    expect(result.speakers).toBeCloseTo(4 / 7);
    expect(compare(said, [])).toEqual({ words: 7, accuracy: 0, speakers: 0 });
  });

  it("reads the recorded calls' turns with the customer's side marked", () => {
    for (const id of RECORDED) expect(new Set(turnsOf(id).map((t) => t.role)).size, id).toBe(2);
  });
});

const wav = encodeWav(new Int16Array(SAMPLE_RATE));
const audio = (bytes: Uint8Array<ArrayBuffer>) => {
  const form = new FormData();
  form.set("file", new Blob([bytes]));
  return form;
};

describe("the limit on spending", () => {
  it("sends nothing to another address, nothing past the request limit, and nothing that could pass the money limit", async () => {
    const send = vi.fn(async () => new Response("{}"));
    const open = guard(send as never, () => {}, { calls: 2, usd: 0.3 });
    await expect(open.fetcher("https://example.com/", { method: "POST", body: "{}" })).rejects.toThrow("address");
    for (let i = 0; i < 2; i++) await open.fetcher(GROQ_AUDIO_URL, { method: "POST", body: audio(wav) });
    await expect(open.fetcher(GROQ_AUDIO_URL, { method: "POST", body: audio(wav) })).rejects.toThrow("limit of 2");
    // A request whose answer could be a million tokens at the ceiling price.
    const dear = guard(send as never, () => {});
    const body = JSON.stringify({ model: "x", max_tokens: 1_000_000, messages: [] });
    await expect(dear.fetcher(OPENROUTER_URL, { method: "POST", body })).rejects.toThrow(`$${AUDIO_MAX_USD.toFixed(2)}`);
    expect(send).toHaveBeenCalledTimes(2);
  });
});

function run(over: Partial<AudioEval> = {}) {
  const lines: string[] = [];
  const keep = vi.fn();
  const loadSettings = vi.fn();
  const code = audioEval({ dry: true, env: {}, loadSettings, say: (line) => lines.push(line), send: audioStandIn, read: () => encodeWav(new Int16Array(SAMPLE_RATE * 3)), keep, ...over });
  return { code, lines, keep, loadSettings };
}

describe("the run", () => {
  it("walks both candidates over the three recordings against stand-ins, and keeps no result of a dry run", async () => {
    const { code, lines, keep, loadSettings } = run();
    expect(await code).toBe(0);
    expect(lines.filter((l) => /^\| (groq-haiku|openrouter-voxtral) \| C\d /.test(l))).toHaveLength(6);
    expect(lines.filter((l) => /^(PASS|FAIL) /.test(l))).toHaveLength(2);
    expect(lines.join("\n")).toContain("3 of 3 recordings done");
    expect([keep.mock.calls.length, loadSettings.mock.calls.length]).toEqual([0, 0]);
  });

  it("sends nothing for real without the owner's go, in CI, or without the recordings", async () => {
    for (const over of [{ dry: false }, { dry: false, env: { PINQUOTE_LIVE_GO: "yes", CI: "1" } }, { read: () => null }] as Partial<AudioEval>[]) {
      const send = vi.fn(audioStandIn);
      const { code, loadSettings } = run({ send, ...over });
      expect(await code).toBe(1);
      expect([send.mock.calls.length, loadSettings.mock.calls.length]).toEqual([0, 0]);
    }
  });
});
