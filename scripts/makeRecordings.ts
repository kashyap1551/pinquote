import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { encodeWav, readWav, SAMPLE_RATE, secondsOf } from "../src/lib/audio/wav";
import { RECORDED, RECORDINGS_DIR, turnsOf } from "../src/lib/day0/audioEval";

// PQ-29: makes test recordings from three of the invented calls with macOS "say", one voice for the interviewer and another for the
// customer, and a short pause between turns. Nothing leaves this computer. The recordings are not committed (.gitignore).
// npm run recordings

const VOICES = { interviewer: "Daniel", customer: "Samantha" } as const;
const PAUSE = new Int16Array(SAMPLE_RATE * 0.4);

const temporary = mkdtempSync(join(tmpdir(), "pinquote-say-"));
try {
  mkdirSync(RECORDINGS_DIR, { recursive: true });
  for (const id of RECORDED) {
    const parts: Int16Array[] = [];
    for (const [i, turn] of turnsOf(id).entries()) {
      const file = join(temporary, `${id}-${i}.wav`);
      // The words go in on standard input, so that none of them is taken for an option.
      const said = spawnSync("say", ["-v", VOICES[turn.role], "--file-format=WAVE", "--data-format=LEI16@16000", "-o", file, "-f", "-"], { input: turn.text });
      const samples = said.status === 0 ? readWav(readFileSync(file)) : null;
      if (!samples?.length) throw new Error(`"say" made no sound for turn ${i + 1} of ${id}. It needs macOS with the voices ${Object.values(VOICES).join(" and ")}.`);
      parts.push(samples, PAUSE);
    }
    const all = new Int16Array(parts.reduce((sum, p) => sum + p.length, 0));
    parts.reduce((at, p) => (all.set(p, at), at + p.length), 0);
    const path = join(RECORDINGS_DIR, `${id}.wav`);
    writeFileSync(path, encodeWav(all));
    console.log(`${path}: ${(secondsOf(all.length) / 60).toFixed(1)} minutes, ${((44 + all.length * 2) / 1024 / 1024).toFixed(1)} MB`);
  }
} finally {
  rmSync(temporary, { recursive: true, force: true });
}
