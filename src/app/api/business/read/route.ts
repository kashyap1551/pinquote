import { handleRead } from "../../../../lib/business/handler";

// One conversation of the business report. Everything it does is in handler.ts, where the tests reach it.

export const maxDuration = 120;

export const POST = (request: Request) => handleRead(request);
