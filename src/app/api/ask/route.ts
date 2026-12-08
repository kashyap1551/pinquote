import { handleAsk } from "../../../lib/ask/handler";

// "Ask your customers". Everything it does is in handler.ts, where the tests reach it.

export const maxDuration = 120;

export const POST = (request: Request) => handleAsk(request);
