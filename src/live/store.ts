import { browserStore } from "../lib/browserStore";

// The one place live mode keeps its calls and results: this browser's own storage. "Delete everything" is deleteSession(), with the feedback.

export const SESSION_KEY = "pinquote-live";

export const { subscribe: subscribeSession, read: readSession, save: saveSession, remove: deleteSession } = browserStore(SESSION_KEY);
