// What live mode takes, held in the browser and again on the server. The length of one call is the input gate's (gate.ts, MAX_CHARACTERS).

export const MAX_CALLS = 12;
/** Turns in one call: many very short ones stay under the character limit. */
export const MAX_LINES = 5_000;

/** The request header that carries the access code. */
export const CODE_HEADER = "x-access-code";

export const LIVE_PATH = "/api/live";

// The spec drafter.
export const SPEC_PATH = "/api/spec";
export const MAX_THEME_NAME = 200;

// "Ask your customers".
export const ASK_PATH = "/api/ask";
export const MAX_QUESTION = 500;
/** Far above what twelve calls give. */
export const MAX_QUOTES = 1_000;

// A call recording (PQ-29). The browser turns the file into pieces of 16 kHz mono WAV and sends them one at a time, because the host
// refuses a request over 4.5 MB (https://vercel.com/docs/functions/limitations).
export const TRANSCRIBE_PATH = "/api/transcribe";
export const SPEAKERS_PATH = "/api/speakers";
/** The request header that says the consent box is ticked. */
export const CONSENT_HEADER = "x-consent";
export const AUDIO_EXTENSIONS = ["mp3", "m4a", "wav", "webm", "mp4", "mov"] as const;
/** An hour of plain stereo sound is 635 MB, an hour of video a few hundred. 800 MB was read in Chromium and WebKit (docs/rounds/PQ-63-report.md). */
export const MAX_AUDIO_FILE_BYTES = 800 * 1024 * 1024;
/** About what fills the longest transcript the input gate takes, and it bounds what one recording can cost. */
export const MAX_AUDIO_MINUTES = 60;
export const PIECE_SECONDS = 120;
export const MAX_PIECE_BYTES = 4_000_000;
/** Sentences in one recording. */
export const MAX_UNITS = 3_000;
/** A day's minutes of audio, for each run the daily cap allows: 20 runs, 300 minutes. A cap of 0 stops recordings too. */
export const AUDIO_MINUTES_PER_RUN = 15;
