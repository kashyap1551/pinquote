// The visitor's choice of Light, Dark or System. It is the data-theme attribute of the page; with none, the system's setting decides (globals.css).
// The browser's storage only remembers it: where storage is blocked, the switch still works for as long as the page is open.

export const THEME_KEY = "pinquote-theme";

/** Runs in the head, before the first paint, so that a remembered choice does not flash the other colours. */
export const THEME_SCRIPT = `try{var t=localStorage.getItem("${THEME_KEY}");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){/* no storage: the system's setting stays */}`;
