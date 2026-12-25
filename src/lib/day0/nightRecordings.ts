import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { TRANSCRIBER, TRANSCRIBERS } from "../ai/models";
import type { Marked } from "../audio/units";
import { cutPieces, encodeWav, readWav, secondsOf } from "../audio/wav";
import { chooseOurs, readDraft } from "../business/conversation";
import { teamOf } from "../business/team";
import { requireSetting } from "../config";
import { CODE_HEADER, CONSENT_HEADER, PIECE_SECONDS } from "../live/limits";
import { compare, hear, percent, type Session } from "./audioEval";
import { NIGHT_DIR, nightFetch, nightLimit, openLedger, SHARE } from "./night";
import { readBusiness, readConversations, type Item } from "./rotaplum";

// PQ-63: eight conversations of round 1, read out by this Mac's voices, go once through the product's own transcription step. Paid from the
// night's ledger, at most $0.50 of it in all runs together. A recording that was heard whole is kept and not paid again.
// npm run recordings -- --rotaplum
// npm run eval -- --rotaplum --recordings --dry     sends nothing
// npm run eval -- --rotaplum --recordings           needs PINQUOTE_NIGHT_USD, set by the owner

export const NIGHT_RECORDINGS = [
  { id: "01", sound: "clear" },
  { id: "02", sound: "clear" },
  { id: "04", sound: "noisy" },
  { id: "05", sound: "clear" },
  { id: "07", sound: "clear" },
  { id: "09", sound: "phone" },
  { id: "11", sound: "noisy" },
  { id: "12", sound: "phone" },
] as const;
export const NIGHT_RECORDINGS_DIR = join("recordings", "rotaplum");
const MAX_USD = 0.5;
const KEPT = join(NIGHT_DIR, "recordings.json");

/** What was said, by whom, in order. */
export function spoken({ row, text, name }: Item): { speaker: string; text: string; role: Marked["role"] }[] {
  const team = teamOf(readBusiness());
  const read = readDraft(name, text, team);
  const draft = read.ours.length > 0 ? read : chooseOurs(read, [row.speaker], team);
  return draft.turns.map((turn) => ({ speaker: turn.speaker, text: turn.text, role: draft.ours.includes(turn.speaker) ? "interviewer" : "customer" }));
}

/** What the night's ledger may reach in this test: MAX_USD for all its runs together, and never more than the night's limit. Only this test uses the transcription model at night. */
export function recordingsLimit(limitUsd: number, requests: readonly { model: string; usd: number }[]): number {
  const before = requests.reduce((sum, r) => sum + r.usd, 0);
  const earlier = requests.reduce((sum, r) => sum + (r.model === TRANSCRIBERS[TRANSCRIBER].model ? r.usd : 0), 0);
  return Math.min(limitUsd, (before + Math.max(0, MAX_USD - earlier)) / SHARE);
}

type Heard = Record<string, { units: Marked[] | null; seconds: number }>;

export async function nightRecordings({ dry, env, loadSettings, say }: { dry: boolean; env: Record<string, string | undefined>; loadSettings: () => void; say: (line: string) => void }): Promise<number> {
  // Read before any settings file, so that a file cannot set it.
  const limitUsd = nightLimit(env);
  const items = new Map(readConversations(false).map((item) => [item.row.id, item]));
  const recordings = NIGHT_RECORDINGS.flatMap(({ id, sound }) => {
    const path = join(NIGHT_RECORDINGS_DIR, `${id}.wav`);
    const samples = existsSync(path) ? readWav(readFileSync(path)) : null;
    return samples ? [{ id, sound, samples, pieces: cutPieces(samples, PIECE_SECONDS) }] : [];
  });
  if (recordings.length < NIGHT_RECORDINGS.length) {
    say("Nothing was sent: make the recordings first, with npm run recordings -- --rotaplum");
    return 1;
  }
  const minutes = recordings.reduce((sum, r) => sum + secondsOf(r.samples.length), 0) / 60;
  say(`${recordings.length} recordings, ${minutes.toFixed(1)} minutes, ${recordings.reduce((sum, r) => sum + r.pieces.length, 0)} requests to ${TRANSCRIBERS[TRANSCRIBER].model}; at most $${MAX_USD.toFixed(2)}`);
  if (dry) {
    say(`dry run: nothing is sent. The largest piece is ${(Math.max(...recordings.flatMap((r) => r.pieces.map((piece) => encodeWav(piece).length))) / 1e6).toFixed(1)} MB.`);
    return 0;
  }

  const heard: Heard = existsSync(KEPT) ? (JSON.parse(readFileSync(KEPT, "utf8")) as Heard) : {};
  const missing = recordings.filter((r) => !heard[r.id]?.units);
  if (missing.length > 0) {
    if (limitUsd === null) {
      say("Nothing was sent. A paid run needs PINQUOTE_NIGHT_USD, set by the owner: the most the whole night may cost, in US dollars.");
      return 1;
    }
    const ledger = openLedger();
    const before = ledger.spent();
    loadSettings();
    const code = "opened-inside-this-process";
    const lines: string[] = [];
    const session: Session = {
      settings: { LIVE_MODE: "on", ACCESS_CODE: code, LIVE_DAILY_CAP: "100", OPENROUTER_API_KEY: requireSetting("OPENROUTER_API_KEY", env) },
      headers: { [CODE_HEADER]: code, [CONSENT_HEADER]: "yes" },
      guarded: { fetcher: nightFetch(fetch, ledger, recordingsLimit(limitUsd, ledger.data.requests)), spent: { calls: 0, worstUsd: 0 } },
      lines,
      log: (line) => void lines.push(line),
    };
    await Promise.all(
      missing.map(async ({ id, samples }) => {
        const { units, seconds } = await hear(session, TRANSCRIBER, samples);
        heard[id] = { units, seconds };
        writeFileSync(KEPT, JSON.stringify(heard));
      }),
    );
    for (const line of new Set(lines.filter((one) => /fail|refused|cap/i.test(one)))) say(line);
    say(`cost of this run: $${(ledger.spent() - before).toFixed(4)}; the night so far: $${ledger.spent().toFixed(4)} of $${limitUsd}`);
  }

  say("| Recording | Sound | Minutes | Words | Word accuracy | Speakers right | Seconds |");
  say("|---|---|---|---|---|---|---|");
  const results = recordings.map(({ id, sound, samples }) => {
    const { units, seconds } = heard[id];
    const result = units && compare(spoken(items.get(id)!), units);
    say(`| ${id} | ${sound} | ${(secondsOf(samples.length) / 60).toFixed(1)} | ${result?.words ?? "-"} | ${result ? percent(result.accuracy) : "failed"} | ${result ? percent(result.speakers) : "failed"} | ${seconds.toFixed(0)} |`);
    return result;
  });
  const done = results.filter((r) => r !== null);
  const total = done.reduce((sum, r) => sum + r.words, 0);
  const share = (of: "accuracy" | "speakers") => percent(done.reduce((sum, r) => sum + r[of] * r.words, 0) / Math.max(1, total));
  say(`all: words ${share("accuracy")}, speakers ${share("speakers")}, ${done.length} of ${results.length} recordings written down`);
  return done.length === results.length ? 0 : 1;
}
