import { execFile, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import sample from "../src/demo/sample.json";
import { babble, gain, layOut, mixAtSnr, phoneLine, resample, rms, whiteNoise } from "../src/lib/audio/degrade";
import { encodeWav, readWav, SAMPLE_RATE, secondsOf } from "../src/lib/audio/wav";
import { CONDITIONS, HARD_DIR, readHardKey, type ConditionId } from "../src/lib/day0/hardSet";
import { NIGHT_RECORDINGS, NIGHT_RECORDINGS_DIR, spoken } from "../src/lib/day0/nightRecordings";
import { readConversations } from "../src/lib/day0/rotaplum";
import { RECORDED, RECORDINGS_DIR, turnsOf, type Turn } from "../src/lib/day0/audioEval";

// PQ-29: makes test recordings from three of the invented calls with macOS "say", one voice for the interviewer and another for the
// customer, and a short pause between turns. Nothing leaves this computer. The recordings are not committed (.gitignore).
// npm run recordings
// PQ-31: with --sample it makes instead the one short recording the site plays, from src/demo/sample.json. That one is committed.
// PQ-32: it is read by Kokoro, not by "say", whose voices Apple does not allow to be published (docs/DECISIONS.md). Kokoro is not one
// of this project's packages: the owner installs it by hand into .cache/kokoro (ignored by git), and its first run downloads the model.
// npm install --prefix .cache/kokoro kokoro-js@1.2.1
// npm run recordings -- --sample
// PQ-42: with --hard it makes the 12 hard recordings of docs/rounds/PQ-42.md (two scripts, six conditions) into recordings/hard/, from Kokoro voices
// (American and British) and the noise of src/lib/audio/degrade.ts. The same files every time: the noise has fixed seeds. Not committed (.gitignore).
// npm run recordings -- --hard
// PQ-63: with --rotaplum it makes eight recordings of the invented company into recordings/rotaplum/, with "say", a voice for each speaker.
// npm run recordings -- --rotaplum

const VOICES = { interviewer: "Daniel", customer: "Samantha" } as const;
const SAMPLE_VOICES = { interviewer: "am_michael", customer: "af_heart" } as const;
const SAMPLE_FILE = "public/sample-recording.m4a";
const PAUSE_SECONDS = 0.4;

const temporary = mkdtempSync(join(tmpdir(), "pinquote-say-"));

/** The turns read out by "say", one voice for each side, as one WAV file at `path`. */
function record(id: string, turns: Pick<Turn, "role" | "text">[], path: string) {
  const pause = new Int16Array(SAMPLE_RATE * PAUSE_SECONDS);
  const parts: Int16Array[] = [];
  for (const [i, turn] of turns.entries()) {
    const file = join(temporary, `${id}-${i}.wav`);
    // The words go in on standard input, so that none of them is taken for an option.
    const said = spawnSync("say", ["-v", VOICES[turn.role], "--file-format=WAVE", "--data-format=LEI16@16000", "-o", file, "-f", "-"], { input: turn.text });
    const samples = said.status === 0 ? readWav(readFileSync(file)) : null;
    if (!samples?.length) throw new Error(`"say" made no sound for turn ${i + 1} of ${id}. It needs macOS with the voices ${Object.values(VOICES).join(" and ")}.`);
    parts.push(samples, pause);
  }
  const all = new Int16Array(parts.reduce((sum, p) => sum + p.length, 0));
  parts.reduce((at, p) => (all.set(p, at), at + p.length), 0);
  writeFileSync(path, encodeWav(all));
  console.log(`${path}: ${(secondsOf(all.length) / 60).toFixed(1)} minutes, ${((44 + all.length * 2) / 1024 / 1024).toFixed(1)} MB`);
}

/** As much of kokoro-js as is used here. */
type Sound = { audio: Float32Array; sampling_rate: number; save(path: string): Promise<unknown> };
type Kokoro = { KokoroTTS: { from_pretrained(model: string, options: object): Promise<{ generate(text: string, options: { voice: string }): Promise<Sound> }> } };

/** The sample, one Kokoro voice for each side, as the file the site plays. */
async function loadKokoro() {
  let kokoro: Kokoro;
  try {
    kokoro = createRequire(resolve(".cache/kokoro/package.json"))("kokoro-js") as Kokoro;
  } catch (error) {
    throw new Error('Kokoro could not be loaded, so nothing was made. The command that installs it is at the top of scripts/makeRecordings.ts.', { cause: error });
  }
  return kokoro.KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", { dtype: "q8", device: "cpu" });
}

async function recordSample(turns: Pick<Turn, "role" | "text">[]) {
  const tts = await loadKokoro();
  // One side's sentences in a row are read in one go: the model is weak on a few words by themselves.
  const together: Pick<Turn, "role" | "text">[] = [];
  for (const turn of turns) {
    const last = together.at(-1);
    if (last?.role === turn.role) last.text += ` ${turn.text}`;
    else together.push({ role: turn.role, text: turn.text });
  }
  const sounds: Sound[] = [];
  for (const turn of together) sounds.push(await tts.generate(turn.text, { voice: SAMPLE_VOICES[turn.role] }));
  const rate = sounds[0].sampling_rate;
  const gap = Math.round(rate * PAUSE_SECONDS);
  const all = new Float32Array(sounds.reduce((sum, sound) => sum + sound.audio.length + gap, 0));
  sounds.reduce((at, sound) => (all.set(sound.audio, at), at + sound.audio.length + gap), 0);
  const wav = join(temporary, "sample.wav");
  // The library's own kind of sound, which knows how to write itself.
  await new (sounds[0].constructor as new (audio: Float32Array, rate: number) => Sound)(all, rate).save(wav);
  mkdirSync("public", { recursive: true });
  // AAC, so that a phone downloads a small file. afconvert is part of macOS.
  const packed = spawnSync("afconvert", ["-f", "m4af", "-d", "aac", "-b", "40000", wav, SAMPLE_FILE]);
  if (packed.status !== 0) throw new Error(`afconvert could not write ${SAMPLE_FILE}.`);
  console.log(`${SAMPLE_FILE}: ${(all.length / rate).toFixed(0)} seconds, ${(statSync(SAMPLE_FILE).size / 1024).toFixed(0)} KB`);
}

// PQ-42: the voices of the two accents Kokoro's English has: American and British.
const ACCENTS = { us: { interviewer: "am_michael", customer: "af_heart" }, uk: { interviewer: "bm_george", customer: "bf_emma" } } as const;
const HARD_PAUSE = 0.4;

/** A name's number, so that every recording has its own fixed seed. */
const seedOf = (text: string) => [...text].reduce((sum, c) => (Math.imul(sum, 31) + c.charCodeAt(0)) >>> 0, 7);

/** The 12 hard recordings (docs/rounds/PQ-42.md): each script read in two accents, then made hard in the ways of the conditions. */
async function recordHard() {
  const tts = await loadKokoro();
  mkdirSync(HARD_DIR, { recursive: true });
  const key = readHardKey();
  // Each script's turns in each accent, one sound for each stretch of one speaker (as the sample does: the model is weak on a few words alone).
  const read = async (turns: { role: Turn["role"]; text: string }[], accent: keyof typeof ACCENTS) => {
    const together: { role: Turn["role"]; text: string }[] = [];
    for (const turn of turns) {
      const last = together.at(-1);
      if (last?.role === turn.role) last.text += ` ${turn.text}`;
      else together.push({ role: turn.role, text: turn.text });
    }
    const sounds = [];
    for (const turn of together) {
      const made = await tts.generate(turn.text, { voice: ACCENTS[accent][turn.role] });
      sounds.push({ role: turn.role, samples: resample(made.audio, made.sampling_rate, SAMPLE_RATE) });
    }
    return sounds;
  };
  const clean = new Map<string, Awaited<ReturnType<typeof read>>>();
  for (const script of key.scripts) for (const accent of ["us", "uk"] as const) clean.set(`${script.id}-${accent}`, await read(script.turns, accent));
  // The murmur of a cafe is made from the other script's voices too, played backwards.
  const voices = [...clean.values()].flatMap((sounds) => sounds.map((sound) => sound.samples));

  for (const script of key.scripts) {
    const us = clean.get(`${script.id}-us`)!;
    const turnsOf = (sounds: typeof us) => sounds.map((sound) => sound.samples);
    const plain = (sounds: typeof us) => layOut(turnsOf(sounds), { gap: HARD_PAUSE, overlap: 0, overlapEvery: 1 }).samples;
    const made: Record<ConditionId, () => Int16Array> = {
      "clean-us": () => plain(us),
      "clean-uk": () => plain(clean.get(`${script.id}-uk`)!),
      cafe: () => {
        const speech = plain(us);
        return mixAtSnr(speech, babble(voices, speech.length, seedOf(`${script.id}-cafe`)), 8);
      },
      phone: () => phoneLine(plain(us), seedOf(`${script.id}-phone`)),
      crosstalk: () => layOut(turnsOf(us), { gap: HARD_PAUSE, overlap: 1.2, overlapEvery: 2 }).samples,
      quiet: () => {
        const quiet = us.map((sound) => (sound.role === "customer" ? gain(sound.samples, -18) : sound.samples));
        const speech = layOut(quiet, { gap: HARD_PAUSE, overlap: 0, overlapEvery: 1 }).samples;
        return mixAtSnr(speech, whiteNoise(speech.length, seedOf(`${script.id}-quiet`)), 15);
      },
    };
    for (const { id: condition } of CONDITIONS) {
      const samples = made[condition]();
      const path = join(HARD_DIR, `${script.id}-${condition}.wav`);
      writeFileSync(path, encodeWav(samples));
      console.log(`${path}: ${secondsOf(samples.length).toFixed(1)} seconds, loudness ${rms(samples).toFixed(0)}`);
    }
  }
}

const MANY_VOICES = ["Daniel", "Samantha", "Karen", "Moira", "Rishi", "Tessa"];

/** Eight conversations of round 1, each speaker with a voice of their own, two with a murmur behind them and two as a phone line gives them. */
async function recordRotaplum() {
  mkdirSync(NIGHT_RECORDINGS_DIR, { recursive: true });
  const items = readConversations(false);
  const read = async (voice: string, text: string, file: string) => {
    await new Promise<void>((done, failed) => {
      execFile("say", ["-v", voice, "--file-format=WAVE", "--data-format=LEI16@16000", "-o", file, "-f", "-"], (error) => (error ? failed(error) : done())).stdin!.end(text);
    });
    const samples = readWav(readFileSync(file));
    if (!samples?.length) throw new Error(`"say" made no sound with the voice ${voice}.`);
    return samples;
  };
  const speech = await Promise.all(
    NIGHT_RECORDINGS.map(async ({ id }, n) => {
      const turns = spoken(items.find((item) => item.row.id === id)!);
      const speakers = [...new Set(turns.map((turn) => turn.speaker))];
      const sounds: Int16Array[] = [];
      for (const [i, turn] of turns.entries()) sounds.push(await read(MANY_VOICES[(n + speakers.indexOf(turn.speaker)) % MANY_VOICES.length], turn.text, join(temporary, `r${id}-${i}.wav`)));
      return layOut(sounds, { gap: PAUSE_SECONDS, overlap: 0, overlapEvery: 1 }).samples;
    }),
  );
  for (const [n, { id, sound }] of NIGHT_RECORDINGS.entries()) {
    const clear = speech[n];
    const others = speech.filter((_, i) => i !== n).map((other) => other.subarray(0, 60 * SAMPLE_RATE));
    const samples = sound === "noisy" ? mixAtSnr(clear, babble(others, clear.length, seedOf(id)), 8) : sound === "phone" ? phoneLine(clear, seedOf(id)) : clear;
    writeFileSync(join(NIGHT_RECORDINGS_DIR, `${id}.wav`), encodeWav(samples));
    console.log(`${id}.wav: ${sound}, ${(secondsOf(samples.length) / 60).toFixed(1)} minutes`);
  }
}

async function main() {
  try {
    if (process.argv.includes("--rotaplum")) await recordRotaplum();
    else if (process.argv.includes("--hard")) await recordHard();
    else if (process.argv.includes("--sample")) await recordSample(sample.units as Pick<Turn, "role" | "text">[]);
    else {
      mkdirSync(RECORDINGS_DIR, { recursive: true });
      for (const id of RECORDED) record(id, turnsOf(id), join(RECORDINGS_DIR, `${id}.wav`));
    }
  } finally {
    rmSync(temporary, { recursive: true, force: true });
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
