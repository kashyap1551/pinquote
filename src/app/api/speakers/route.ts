import { handleSpeakers } from "../../../lib/audio/handler";

// Marks who spoke. Everything it does is in handler.ts, where the tests reach it.

export const maxDuration = 300;

export const POST = (request: Request) => handleSpeakers(request);
