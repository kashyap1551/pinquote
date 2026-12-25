import { handleGroup } from "../../../../lib/business/handler";

// The grouping of the business report: the longest of the AI steps.

export const maxDuration = 300;

export const POST = (request: Request) => handleGroup(request);
