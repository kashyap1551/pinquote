// One value in this browser's own storage, held in memory when the browser will not save. Nothing here sends anything anywhere.

export function browserStore(key: string) {
  /** Held in memory when the browser will not save. */
  let held: string | null = null;
  const listeners = new Set<() => void>();
  const changed = () => listeners.forEach((listener) => listener());

  function put(text: string): boolean {
    try {
      localStorage.setItem(key, text);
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

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      // Another tab of this site saved or deleted.
      window.addEventListener("storage", listener);
      return () => {
        listeners.delete(listener);
        window.removeEventListener("storage", listener);
      };
    },

    read(): string | null {
      if (held !== null) return held;
      try {
        return localStorage.getItem(key);
      } catch {
        // Storage is blocked: nothing was ever saved.
        return null;
      }
    },

    /** False when the browser would not save: the value then lasts as long as the page. */
    save(value: object): boolean {
      return put(JSON.stringify(value));
    },

    /** The same for a text as `read` gave it. */
    put,

    /** False when what was saved could not be removed: the caller says so. */
    remove(): boolean {
      // A value held in memory was never saved, so there is nothing in storage to fail to remove.
      const neverSaved = held !== null;
      held = null;
      let gone = true;
      try {
        localStorage.removeItem(key);
      } catch {
        gone = neverSaved;
      }
      changed();
      return gone;
    },
  };
}
