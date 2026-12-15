"use client";

import { useSyncExternalStore } from "react";

// Where the visitor is stands in the address (?view=, ?theme=, ?panel=), so that Back works and a link opens the same place.
// It is changed with the browser's own history, which asks the server for nothing.

const CHANGED = "pinquote:address";

export function subscribeAddress(changed: () => void) {
  window.addEventListener("popstate", changed);
  window.addEventListener(CHANGED, changed);
  return () => {
    window.removeEventListener("popstate", changed);
    window.removeEventListener(CHANGED, changed);
  };
}

export function useAddress(): URLSearchParams {
  return new URLSearchParams(
    useSyncExternalStore(
      subscribeAddress,
      () => window.location.search,
      () => "",
    ),
  );
}

const urlOf = (params: URLSearchParams) => (params.size > 0 ? `?${params}` : window.location.pathname);

/** A new step in the history, one Back away. It notes where it came from, so that closing knows whether Back would close it. */
export function goTo(params: URLSearchParams) {
  window.history.pushState({ from: window.location.search }, "", urlOf(params));
  window.dispatchEvent(new Event(CHANGED));
}

/** Closes what `keys` name. By Back when that undoes the step that opened it; what a link opened has no such step, and is taken out of the address. */
export function leave(...keys: string[]) {
  const from: unknown = window.history.state?.from;
  if (typeof from === "string" && !new URLSearchParams(from).has(keys[0])) return window.history.back();
  const params = new URLSearchParams(window.location.search);
  for (const key of keys) params.delete(key);
  window.history.replaceState(null, "", urlOf(params));
  window.dispatchEvent(new Event(CHANGED));
}
