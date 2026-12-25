// What the business report takes, held in the browser and again on the server (PQ-60).

export const READ_PATH = "/api/business/read";
export const GROUP_PATH = "/api/business/group";

/** Characters in the description of a business. */
export const MAX_DESCRIPTION = 20_000;
/** Moments in one report: far above what 60 conversations give. */
export const MAX_MOMENTS = 1_500;
export const MAX_SUMMARY = 600;
/** Conversations a visitor without an access code may have read in a day, where that is switched on. */
export const TRY_CONVERSATIONS = 3;
/** Conversations read at one time. */
export const AT_ONCE = 4;
