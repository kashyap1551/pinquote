// Invented values put where the secret settings go, in the server under test. They open nothing: live mode stays switched off there.
// e2e/served.e2e.ts looks for them in everything a visitor can get.

export const CANARIES = {
  GROQ_API_KEY: "invented-canary-groq-key-7b21",
  OPENROUTER_API_KEY: "invented-canary-openrouter-key-7b21",
  ANTHROPIC_API_KEY: "invented-canary-anthropic-key-7b21",
  ACCESS_CODE: "invented-canary-access-code-7b21",
};
