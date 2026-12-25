import { browserStore } from "../lib/browserStore";
import { NO_WORK, parseWork, type Work } from "./business";

// The one place the visitor's own report is kept: this browser's storage. "Delete everything" removes it, with the notes on it.

export const WORK_KEY = "pinquote-report";
export const workStore = browserStore(WORK_KEY);

/** Changes what is saved now, which another tab may have changed since. False: this browser would not save it, and it lasts as long as the page. */
export const changeWork = (change: (work: Work) => Work): boolean => workStore.save(change(parseWork(workStore.read()) ?? NO_WORK));
