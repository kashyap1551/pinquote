import { handleTranscribe } from "../../../lib/audio/handler";

// One piece of a recording. Everything it does is in handler.ts, where the tests reach it.

/** A busy transcription service can ask to be waited for. */
export const maxDuration = 300;

export const POST = (request: Request) => handleTranscribe(request);
