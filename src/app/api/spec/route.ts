import { handleSpec } from "../../../lib/spec/handler";

// The spec drafter. Everything it does is in handler.ts, where the tests reach it.

export const maxDuration = 120;

export const POST = (request: Request) => handleSpec(request);
