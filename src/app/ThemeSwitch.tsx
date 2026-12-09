"use client";

import { useSyncExternalStore } from "react";
import { THEME_KEY } from "./theme";
import { THEME } from "./wording";

const CHOICES = ["light", "dark", "system"] as const;

function subscribe(changed: () => void) {
  const observer = new MutationObserver(changed);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}

function choose(choice: (typeof CHOICES)[number]) {
  if (choice === "system") delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = choice;
  try {
    if (choice === "system") localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, choice);
  } catch {
    // Storage is blocked or full: the choice holds until the page is left, and nothing else depends on it.
  }
}

export function ThemeSwitch() {
  const chosen = useSyncExternalStore(
    subscribe,
    () => document.documentElement.dataset.theme ?? "system",
    () => "system",
  );
  return (
    <div role="group" aria-label={THEME.label} className="theme-switch" data-qa-skip="changes the colours, not the words">
      {CHOICES.map((choice) => (
        <button key={choice} type="button" aria-pressed={chosen === choice} onClick={() => choose(choice)}>
          {THEME[choice]}
        </button>
      ))}
    </div>
  );
}
