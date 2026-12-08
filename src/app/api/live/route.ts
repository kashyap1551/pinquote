import { handleLive } from "../../../lib/live/handler";

// The one route of live mode. Everything it does is in handler.ts, where the tests reach it.

/** Twelve long calls take a few minutes at most. */
export const maxDuration = 300;

export const POST = (request: Request) => handleLive(request);
