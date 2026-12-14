import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sample from "../src/demo/sample.json";
import { encodeWav, readWav, SAMPLE_RATE, secondsOf } from "../src/lib/audio/wav";
import { RECORDED, RECORDINGS_DIR, turnsOf, type Turn } from "../src/lib/day0/audioEval";

// PQ-29: makes test recordings from three of the invented calls with macOS "say", one voice for the interviewer and another for the
// customer, and a short pause between turns. Nothing leaves this computer. The recordings are not committed (.gitignore).
// npm run recordings
// PQ-31: with --sample it makes instead the one short recording the site plays, from src/demo/sample.json. That one is committed.
// npm run recordings -- --sample

const VOICES = { interviewer: "Daniel", customer: "Samantha" } as const;
const PAUSE = new Int16Array(SAMPLE_RATE * 0.4);

const temporary = mkdtempSync(join(tmpdir(), "pinquote-say-"));

/** The turns read out, one voice for each side, as one WAV file at `path`. */
function record(id: string, turns: Pick<Turn, "role" | "text">[], path: string) {
  const parts: Int16Array[] = [];
  for (const [i, turn] of turns.entries()) {
    const file = join(temporary, `${id}-${i}.wav`);
    // The words go in on standard input, so that none of them is taken for an option.
    const said = spawnSync("say", ["-v", VOICES[turn.role], "--file-format=WAVE", "--data-format=LEI16@16000", "-o", file, "-f", "-"], { input: turn.text });
    const samples = said.status === 0 ? readWav(readFileSync(file)) : null;
    if (!samples?.length) throw new Error(`"say" made no sound for turn ${i + 1} of ${id}. It needs macOS with the voices ${Object.values(VOICES).join(" and ")}.`);
    parts.push(samples, PAUSE);
  }
  const all = new Int16Array(parts.reduce((sum, p) => sum + p.length, 0));
  parts.reduce((at, p) => (all.set(p, at), at + p.length), 0);
  writeFileSync(path, encodeWav(all));
  console.log(`${path}: ${(secondsOf(all.length) / 60).toFixed(1)} minutes, ${((44 + all.length * 2) / 1024 / 1024).toFixed(1)} MB`);
}

try {
  if (process.argv.includes("--sample")) {
    const wav = join(temporary, "sample.wav");
    record("sample", sample.units as Pick<Turn, "role" | "text">[], wav);
    mkdirSync("public", { recursive: true });
    // AAC, so that a phone downloads about a tenth of the WAV. afconvert is part of macOS.
    const packed = spawnSync("afconvert", ["-f", "m4af", "-d", "aac", "-b", "32000", wav, "public/sample-recording.m4a"]);
    if (packed.status !== 0) throw new Error("afconvert could not write public/sample-recording.m4a.");
    console.log("public/sample-recording.m4a written.");
  } else {
    mkdirSync(RECORDINGS_DIR, { recursive: true });
    for (const id of RECORDED) record(id, turnsOf(id), join(RECORDINGS_DIR, `${id}.wav`));
  }
} finally {
  rmSync(temporary, { recursive: true, force: true });
}
