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
