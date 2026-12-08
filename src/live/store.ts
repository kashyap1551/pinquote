// The one place live mode keeps anything: this browser's own storage. "Delete everything" is deleteSession().

export const SESSION_KEY = "pinquote-live";

/** Held in memory when the browser will not save. */
let held: string | null = null;
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((listener) => listener());

export function subscribeSession(listener: () => void) {
  listeners.add(listener);
  // Another tab of this site saved or deleted.
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function readSession(): string | null {
  if (held !== null) return held;
  try {
    return localStorage.getItem(SESSION_KEY);
  } catch {
    // Storage is blocked: nothing was ever saved.
    return null;
  }
}

/** False when the browser would not save: the results then last as long as the page. */
export function saveSession(session: object): boolean {
  const text = JSON.stringify(session);
  try {
    localStorage.setItem(SESSION_KEY, text);
    held = null;
    changed();
    return true;
  } catch {
    // Blocked or full. The caller says so.
    held = text;
    changed();
    return false;
  }
}

export function deleteSession() {
  held = null;
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // Storage is blocked: nothing was ever saved.
  }
  changed();
}
