import { afterEach, describe, expect, it, vi } from "vitest";
import { ANTHROPIC_URL } from "@/lib/ai/anthropic";
import { STEPS, TRANSCRIBER, TRANSCRIBERS } from "@/lib/ai/models";
import { OPENROUTER_URL, PROVIDER } from "@/lib/ai/openrouter";
import { GROQ_AUDIO_URL, transcribePiece } from "@/lib/ai/transcribe";
import { handleSpeakers, handleTranscribe, transcriberFor, type AudioDeps } from "@/lib/audio/handler";
import { markTurns, sentences, swapRoles, transcriptText, type Unit } from "@/lib/audio/units";
import { cutPieces, encodeWav, readWav, SAMPLE_RATE, toMono } from "@/lib/audio/wav";
import { CODE_HEADER, CONSENT_HEADER, MAX_PIECE_BYTES, PIECE_SECONDS } from "@/lib/live/limits";
import { checkInput } from "@/lib/transcript/gate";
import { fileProblem, relabelled, transcribeRecording } from "@/live/recording";
import { LIVE, RECORDING } from "@/app/wording";

// A call recording (PQ-29): the sound's form and its cutting, the sentences and who said them, and the two routes. The services are
// stand-ins: no test calls the network or an AI.

const CODE = "invented-code-0123456789";
const env = { LIVE_MODE: "on", ACCESS_CODE: CODE, GROQ_API_KEY: "invented-groq-key", ANTHROPIC_API_KEY: "invented-anthropic-key", OPENROUTER_API_KEY: "invented-openrouter-key" };
const allowed = { [CODE_HEADER]: CODE, [CONSENT_HEADER]: "yes" };

/** Sound that is not silence, so that the cutting has something to weigh. */
const tone = (seconds: number) => Int16Array.from({ length: Math.round(seconds * SAMPLE_RATE) }, (_, i) => (i % 40 < 20 ? 8000 : -8000));
const wav = encodeWav(tone(1));

const piece = (body: Uint8Array<ArrayBuffer> = wav, headers: Record<string, string> = allowed) => new Request("http://localhost/api/transcribe", { method: "POST", headers, body });
const speakers = (units: string[], headers: Record<string, string> = allowed) => new Request("http://localhost/api/speakers", { method: "POST", headers, body: JSON.stringify({ units }) });

type Seen = { url: string; init: RequestInit };

/** A stand-in for Groq and OpenRouter, keeping what it was sent. */
function service(reply: () => Response) {
  const seen: Seen[] = [];
  const send = (async (input: RequestInfo | URL, init?: RequestInit) => {
    seen.push({ url: String(input), init: init! });
    return reply();
  }) as typeof fetch;
  return { seen, send };
}

const groqSays = (...texts: string[]) => service(() => Response.json({ text: texts.join(" ") }));

async function run(handle: (request: Request, deps: AudioDeps) => Promise<Response>, request: Request, deps: AudioDeps = {}) {
  const lines: string[] = [];
  const response = await handle(request, { env, counter: { day: "", runs: 0 }, audio: { day: "", seconds: 0 }, log: (line) => lines.push(line), ...deps });
  return { status: response.status, body: (await response.json()) as { error?: string; message?: string; units?: { text: string; role?: string }[] }, lines };
}

afterEach(() => vi.unstubAllGlobals());

describe("the sound", () => {
  it("is written and read back as 16 kHz mono WAV, and nothing else is read", () => {
    const samples = tone(0.01);
    expect(readWav(encodeWav(samples))).toEqual(samples);
    expect(readWav(new TextEncoder().encode("ID3 an mp3 file, not a WAV, padded to be long enough to look at"))).toBeNull();
    const stereo = encodeWav(samples);
    new DataView(stereo.buffer).setUint16(22, 2, true);
    expect(readWav(stereo)).toBeNull();
    const short = encodeWav(samples).slice(0, 60);
    expect(readWav(short), "a file cut off").toBeNull();
  });

  it("mixes channels into one, without going past the loudest a sample can be", () => {
    expect([...toMono([new Float32Array([1, 0.5, -2]), new Float32Array([1, -0.5, -2])])]).toEqual([32767, 0, -32767]);
  });

  it("is cut at a pause near each piece's end, losing nothing, and each piece fits the host's limit", () => {
    const samples = tone(25);
    // A pause from 17.0 to 17.4 seconds.
    samples.fill(0, 17 * SAMPLE_RATE, 17.4 * SAMPLE_RATE);
    const pieces = cutPieces(samples, 20);
    expect(pieces.map((p) => p.length).reduce((a, b) => a + b)).toBe(samples.length);
    expect(pieces).toHaveLength(2);
    expect(pieces[0].length / SAMPLE_RATE).toBeGreaterThan(17);
    expect(pieces[0].length / SAMPLE_RATE).toBeLessThan(17.4);
    expect(cutPieces(tone(3), 20)).toHaveLength(1);
    expect(encodeWav(tone(PIECE_SECONDS)).length).toBeLessThanOrEqual(MAX_PIECE_BYTES);
    expect(MAX_PIECE_BYTES).toBeLessThan(4.5 * 1000 * 1000);
  });
});

describe("the sentences and their speakers", () => {
  it("cuts a stretch that holds a question and its answer", () => {
    expect(sentences(["How does that go? That's the bit I love.", "  ", "No."])).toEqual(["How does that go?", "That's the bit I love.", "No."]);
  });

  it("gives every sentence a speaker from the turn starts, whatever their order", () => {
    const marked = markTurns(["a", "b", "c", "d"], [{ from: 3, speaker: "interviewer" }, { from: 2, speaker: "customer" }, { from: 99, speaker: "customer" }])!;
    expect(marked.map((unit) => unit.role)).toEqual(["customer", "customer", "interviewer", "interviewer"]);
    expect(markTurns(["a"], [{ from: 5, speaker: "customer" }])).toBeNull();
    expect(swapRoles(marked).map((unit) => unit.role)).toEqual(["interviewer", "interviewer", "customer", "customer"]);
  });

  it("writes the checked sentences as a transcript the input gate takes", () => {
    const units = Array.from({ length: 12 }, (_, i) => ({ text: `Sentence number ${i}.`, role: i % 2 ? ("customer" as const) : ("interviewer" as const) }));
    const text = transcriptText([{ text: "First.", role: "interviewer" }, ...units], RECORDING.roles);
    expect(text.split("\n")[0]).toBe("Interviewer: First. Sentence number 0.");
    const gate = checkInput(text, { customer: RECORDING.roles.customer });
    expect(gate.ok && gate.transcript.lines[1]).toMatchObject({ speaker: "Customer", role: "customer", text: "Sentence number 1." });
  });
});

describe("the two candidates", () => {
  // Changing the default changes where recordings go: the privacy page and the upload card must change with it.
  it("default to Voxtral through OpenRouter, with Groq and Claude Haiku kept as the fallback, and the kill switch stays on OpenRouter", () => {
    expect(TRANSCRIBER).toBe("openrouter-voxtral");
    expect(TRANSCRIBERS["groq-haiku"]).toEqual({ provider: "groq", model: "whisper-large-v3-turbo", labels: "label" });
    expect(STEPS.label).toEqual({ provider: "anthropic", model: "claude-haiku-5-5" });
    expect(TRANSCRIBERS["openrouter-voxtral"].provider).toBe("openrouter");
    expect([transcriberFor({}), transcriberFor({ AI_PROVIDER: "openrouter" })]).toEqual(["openrouter-voxtral", "openrouter-voxtral"]);
  });

  it("sends Groq the piece as a file, and takes its sentences", async () => {
    const groq = groqSays("Hello there. How are you?");
    const result = await run(handleTranscribe, piece(), { send: groq.send, transcriber: "groq-haiku" });
    expect(result.body.units).toEqual([{ text: "Hello there." }, { text: "How are you?" }]);
    expect(groq.seen.map((s) => s.url)).toEqual([GROQ_AUDIO_URL]);
    const form = groq.seen[0].init.body as FormData;
    expect([form.get("model"), form.get("response_format")]).toEqual(["whisper-large-v3-turbo", "json"]);
    expect((form.get("file") as Blob).size).toBe(wav.length);
    const line = result.lines.find((l) => l.startsWith("ai step=transcribe"))!;
    expect(line).toContain("model=whisper-large-v3-turbo");
    // Ten seconds are billed for one, at $0.04 an hour.
    expect(line).toContain("cost=$0.0001");
    expect(result.lines.join()).not.toMatch(/invented-|Hello/);
  });

  it("sends OpenRouter the sound with the privacy options, and takes turns that are already marked", async () => {
    const openRouter = service(() => Response.json({ choices: [{ message: { content: JSON.stringify({ turns: [{ speaker: "customer", text: "It breaks. Every week." }] }) }, finish_reason: "stop" }], usage: { prompt_tokens: 1, completion_tokens: 1, cost: 0.001 } }));
    // The default needs no key but OpenRouter's.
    const result = await run(handleTranscribe, piece(), { send: openRouter.send, env: { ...env, GROQ_API_KEY: "", ANTHROPIC_API_KEY: "" } });
    expect(result.body.units).toEqual([{ text: "It breaks.", role: "customer" }, { text: "Every week.", role: "customer" }]);
    expect(openRouter.seen.map((s) => s.url)).toEqual([OPENROUTER_URL]);
    const body = JSON.parse(String(openRouter.seen[0].init.body)) as { model: string; provider: object; messages: { content: unknown }[] };
    expect(body.model).toBe("mistralai/voxtral-small-24b-2507");
    expect(body.provider).toEqual(PROVIDER);
    expect(body.messages[1].content).toEqual([{ type: "text", text: expect.any(String) }, { type: "input_audio", input_audio: { data: Buffer.from(wav).toString("base64"), format: "wav" } }]);
  });

  it("waits when Groq is busy, a few times, and then says so", async () => {
    const waits: number[] = [];
    const busy = service(() => new Response("", { status: 429, headers: { "retry-after": "3" } }));
    const hearing = { apiKey: "invented-groq-key", fetcher: busy.send, sleep: async (ms: number) => void waits.push(ms), onLog: () => {} };
    await expect(transcribePiece(wav, TRANSCRIBERS["groq-haiku"], hearing)).rejects.toMatchObject({ kind: "capacity" });
    expect([busy.seen.length, waits]).toEqual([3, [3000, 3000]]);
    const long = service(() => new Response("", { status: 429, headers: { "retry-after": "600" } }));
    await expect(transcribePiece(wav, TRANSCRIBERS["groq-haiku"], { ...hearing, fetcher: long.send })).rejects.toMatchObject({ kind: "capacity" });
    expect(long.seen).toHaveLength(1);
  });
});

describe("the route that takes the sound", () => {
  it.each([
    ["live mode is off", piece(), { env: { ...env, LIVE_MODE: "" } }, 503, "off"],
    ["the code is wrong", piece(wav, { ...allowed, [CODE_HEADER]: "wrong" }), {}, 401, "access_code"],
    ["the box is not ticked", piece(wav, { [CODE_HEADER]: CODE }), {}, 400, "consent"],
    ["OpenRouter has no key", piece(), { env: { ...env, OPENROUTER_API_KEY: "" } }, 503, "not_set_up"],
    ["Groq, as the fallback, has no key", piece(), { env: { ...env, GROQ_API_KEY: "" }, transcriber: "groq-haiku" as const }, 503, "not_set_up"],
    ["Claude, which marks the speakers after Groq, has no key", piece(), { env: { ...env, ANTHROPIC_API_KEY: "" }, transcriber: "groq-haiku" as const }, 503, "not_set_up"],
    ["it is not a WAV", piece(new TextEncoder().encode("not sound")), {}, 400, "audio"],
    ["it is over the piece limit", piece(new Uint8Array(MAX_PIECE_BYTES + 1)), {}, 413, "audio"],
    ["the daily cap is 0", piece(), { env: { ...env, LIVE_DAILY_CAP: "0" } }, 429, "daily_cap"],
  ])("sends nothing when %s", async (_, request, deps, status, error) => {
    const groq = groqSays("never");
    const result = await run(handleTranscribe, request, { send: groq.send, ...deps });
    expect([result.status, result.body.error]).toEqual([status, error]);
    expect(groq.seen).toHaveLength(0);
    expect(result.lines.join()).not.toContain("invented-");
  });

  it("counts the day's minutes of audio, not the requests", async () => {
    const groq = groqSays("Hello.");
    const audio = { day: "", seconds: 0 };
    // One run a day allows 15 minutes: seven pieces of 120 seconds, and no eighth.
    const two = encodeWav(tone(120));
    const statuses: number[] = [];
    for (let i = 0; i < 8; i++) statuses.push((await run(handleTranscribe, piece(two), { send: groq.send, transcriber: "groq-haiku", audio, env: { ...env, LIVE_DAILY_CAP: "1" } })).status);
    expect(statuses).toEqual([200, 200, 200, 200, 200, 200, 200, 429]);
  });
});

describe("the route that marks who spoke", () => {
  const texts = Array.from({ length: 12 }, (_, i) => (i === 3 ? "Write to noor@example.com please." : `Sentence ${i}.`));

  function claude(answer: object) {
    const seen: { url: string; body: { model: string; messages: { content: string }[] } }[] = [];
    vi.stubGlobal("fetch", (async (input: RequestInfo | URL, init?: RequestInit) => {
      seen.push({ url: String(input), body: JSON.parse(String(init?.body)) });
      return Response.json({ id: "msg_1", type: "message", role: "assistant", model: "claude-haiku-5-5", content: [{ type: "text", text: JSON.stringify(answer) }], stop_reason: "end_turn", stop_sequence: null, usage: { input_tokens: 10, output_tokens: 5 } });
    }) as typeof fetch);
    return seen;
  }

  it("asks Claude Haiku over numbered sentences with emails taken out, and marks every sentence", async () => {
    const seen = claude({ turns: [{ from: 1, speaker: "interviewer" }, { from: 2, speaker: "customer" }] });
    const result = await run(handleSpeakers, speakers(texts));
    expect(result.status).toBe(200);
    expect(result.body.units!.map((u) => u.role)).toEqual(["interviewer", ...Array(11).fill("customer")]);
    expect(seen.map((s) => s.url)).toEqual([`${ANTHROPIC_URL}/v1/messages`]);
    expect(seen[0].body.model).toBe("claude-haiku-5-5");
    expect(seen[0].body.messages[0].content).toContain("4. Write to [email removed] please.");
    expect(result.lines.join()).not.toMatch(/invented-|Sentence|noor/);
  });

  it("sends nothing without consent, for too few sentences or for a call too long to read", async () => {
    const seen = claude({ turns: [] });
    expect((await run(handleSpeakers, speakers(texts, { [CODE_HEADER]: CODE }))).body.error).toBe("consent");
    expect((await run(handleSpeakers, speakers(["One."]))).body.error).toBe("gate");
    expect((await run(handleSpeakers, speakers(Array(20).fill("x".repeat(4_000))))).body.error).toBe("gate");
    expect(seen).toHaveLength(0);
  });
});

describe("the browser's side", () => {
  it("takes only the six kinds of file, up to 800 MB", () => {
    for (const name of ["a.mp3", "a.M4A", "a.wav", "a.webm", "a.mp4", "a.MOV"]) expect(fileProblem({ name, size: 800 * 1024 * 1024 })).toBeNull();
    expect(fileProblem({ name: "a.ogg", size: 1 })).toBe(RECORDING.wrongType);
    expect(fileProblem({ name: "a.mp3", size: 800 * 1024 * 1024 + 1 })).toBe(RECORDING.tooBig);
  });

  it("changes the label of a .mov for the browser that wants it, and of nothing else", () => {
    const file = (label: string) => new TextEncoder().encode(`\0\0\0\u0014ftyp${label}rest`).buffer as ArrayBuffer;
    expect(new TextDecoder().decode(relabelled(file("qt  "))!)).toBe("\0\0\0\u0014ftypmp42rest");
    expect([relabelled(file("mp42")), relabelled(new ArrayBuffer(3))]).toEqual([null, null]);
  });

  /** The product's own routes, answering in place of the network. */
  function server(groq: typeof fetch, transcriber: AudioDeps["transcriber"] = "groq-haiku") {
    const asked: string[] = [];
    const deps: AudioDeps = { env, send: groq, transcriber, counter: { day: "", runs: 0 }, audio: { day: "", seconds: 0 }, log: () => {} };
    const fetcher = (async (path: RequestInfo | URL, init?: RequestInit) => {
      asked.push(String(path));
      const request = new Request(`http://localhost${String(path)}`, init);
      return String(path).endsWith("transcribe") ? handleTranscribe(request, deps) : handleSpeakers(request, { ...deps, provider: () => ({ chat: async (r) => ({ data: r.schema.parse({ turns: [{ from: 1, speaker: "customer" }] }), log: undefined as never }) }) });
    }) as typeof fetch;
    return { asked, fetcher };
  }

  it("sends a long recording piece by piece, then asks once who spoke", async () => {
    const { asked, fetcher } = server(groqSays("One. Two. Three. Four. Five.").send);
    const progress: string[] = [];
    const units = await transcribeRecording(tone(PIECE_SECONDS * 2 + 5), { code: CODE, say: (p) => progress.push(p), fetcher });
    expect(asked).toEqual(["/api/transcribe", "/api/transcribe", "/api/transcribe", "/api/speakers"]);
    expect(units).toHaveLength(15);
    expect(units.every((u) => u.role === "customer")).toBe(true);
    expect(progress).toEqual([RECORDING.progress(1, 3), RECORDING.progress(2, 3), RECORDING.progress(3, 3), RECORDING.marking]);
  });

  it("asks for no speaker marking of its own with the default, which marks them as it writes", async () => {
    const openRouter = service(() => Response.json({ choices: [{ message: { content: JSON.stringify({ turns: [{ speaker: "interviewer", text: "Why?" }, { speaker: "customer", text: "It breaks." }] }) }, finish_reason: "stop" }], usage: { prompt_tokens: 1, completion_tokens: 1 } }));
    const { asked, fetcher } = server(openRouter.send, TRANSCRIBER);
    const units = await transcribeRecording(tone(1), { code: CODE, say: () => {}, fetcher });
    expect(asked).toEqual(["/api/transcribe"]);
    expect(units).toEqual([{ text: "Why?", role: "interviewer" }, { text: "It breaks.", role: "customer" }]);
  });

  it("keeps the pieces before a failure, and sends only the others on a second try", async () => {
    const { asked, fetcher } = server(groqSays("One. Two. Three. Four. Five.").send);
    let cut = true;
    const failing = ((path: string, init: RequestInit) => (cut && asked.length === 2 ? Promise.reject(new Error("offline")) : fetcher(path, init))) as typeof fetch;
    const kept: Unit[][] = [];
    const again = () => transcribeRecording(tone(PIECE_SECONDS * 2 + 5), { code: CODE, say: () => {}, fetcher: failing, kept });
    await expect(again()).rejects.toThrow(LIVE.unreachable);
    cut = false;
    expect(await again()).toHaveLength(15);
    expect(asked).toEqual(["/api/transcribe", "/api/transcribe", "/api/transcribe", "/api/speakers"]);
  });

  it("sends no further piece once the page is left", async () => {
    const { asked, fetcher } = server(groqSays("One.").send);
    const stop = new AbortController();
    const say = (p: string) => p === RECORDING.progress(2, 3) && stop.abort();
    await expect(transcribeRecording(tone(PIECE_SECONDS * 2 + 5), { code: CODE, say, fetcher, signal: stop.signal })).rejects.toThrow();
    expect(asked).toHaveLength(1);
  });

  it("says the server's own reason, and refuses a recording over an hour before sending any of it", async () => {
    const { asked, fetcher } = server(groqSays("One.").send);
    await expect(transcribeRecording(tone(1), { code: "wrong", say: () => {}, fetcher })).rejects.toThrow(LIVE.errors.access_code);
    await expect(transcribeRecording(new Int16Array(3_601 * SAMPLE_RATE), { code: CODE, say: () => {}, fetcher })).rejects.toThrow(RECORDING.tooLong);
    expect(asked).toHaveLength(1);
  });
});
