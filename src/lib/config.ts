// The settings, read from process.env when asked for. Server code and scripts only. Nothing here reads a file, and no message holds a value.

export const SETTING_NAMES = ["GROQ_API_KEY", "OPENROUTER_API_KEY", "ACCESS_CODE", "LIVE_MODE", "LIVE_DAILY_CAP", "AI_PROVIDER", "ANTHROPIC_API_KEY", "AI_DAILY_CALL_CAP", "SPEC_ZDR", "OPEN_TRY", "OPEN_TRY_DAILY_USD"] as const;
export type SettingName = (typeof SETTING_NAMES)[number];

type Environment = Record<string, string | undefined>;

export class MissingSettingError extends Error {
  constructor(readonly setting: SettingName) {
    super(`${setting} is not set. Add it to .env.local on your computer (see .env.local.example), or to the project's settings in Vercel.`);
    this.name = "MissingSettingError";
  }
}

/** The value without surrounding spaces, or undefined when it is not set or empty. */
export function optionalSetting(name: SettingName, env: Environment = process.env): string | undefined {
  return env[name]?.trim() || undefined;
}

/** PQ-49: SPEC_ZDR is on only when it is exactly "on". The spec step's route (provider.ts) and the words of the pages (next.config.ts) both ask here, so they cannot disagree. */
export const specZdrIsOn = (env: Environment = process.env): boolean => optionalSetting("SPEC_ZDR", env) === "on";

/** PQ-64: a few conversations without an access code. On only when it is exactly "on": the routes (business/openTry.ts) and the page (next.config.ts) both ask here. */
export const openTryIsOn = (env: Environment = process.env): boolean => optionalSetting("OPEN_TRY", env) === "on";

export function requireSetting(name: SettingName, env: Environment = process.env): string {
  const value = optionalSetting(name, env);
  if (!value) throw new MissingSettingError(name);
  return value;
}
