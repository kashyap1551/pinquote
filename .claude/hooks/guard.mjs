// Written by the reviewer (PQ-02). A Claude Code PreToolUse hook: it stops what CLAUDE.md forbids before it runs.
// Exit 2 blocks the call and shows the reason to the agent; exit 0 lets it through. Input it cannot read is blocked (it fails closed).
// The builder never edits this file or .claude/settings.json; the reviewer owns them.
import { readFileSync } from "node:fs";

const STOP = "If it is truly needed, stop and say so in the round report: the owner or the reviewer does it.";

// Each rule: a pattern on one part of a shell command (split at ; & | and new lines), and the reason shown.
const SHELL = [
  [/\bgit\s+push\b.*\s(--force|--force-with-lease|-f)(\s|$)/, "force-pushing rewrites history"],
  [/\bgit\s+push\b.*\b(main|master)\b/, "pushing to main (the reviewer merges)"],
  [/\bgit\s+merge(?![\w-])/, "merging (the reviewer merges)"], // "git merge-base" only reads, so it is allowed
  [/\bgh\s+pr\s+merge\b/, "merging a pull request (the reviewer merges)"],
  [/\bgit\s+reset\b.*--hard\b/, "git reset --hard throws work away"],
  [/\bgit\s+clean\b.*\s-[a-zA-Z]*f/, "git clean -f deletes files"],
  [/\bgit\s+branch\b.*\s-D\b/, "force-deleting a branch"],
  [/\bgit\s+(checkout|restore)\s+(--\s+)?\.(\s|$)/, "discarding every change"],
  [/\bgit\s+rebase\b/, "rebasing rewrites history"],
  [/\b(npm|pnpm|yarn|bun)\s+(install|i|add|ci|update|up|upgrade|uninstall|remove|rm|un)(\s|$)/, "installing or removing a package (the owner does that)"],
  [/\bnpx\s+(-y|--yes)\b/, "npx --yes installs a package"],
  // Reading a secrets file: a program that reads or copies, then a .env file (never .env.local.example).
  [/^\s*(sudo\s+)?(cat|less|more|head|tail|grep|egrep|fgrep|rg|sed|awk|source|\.|cp|mv|scp|open|code|vi|vim|nano|xxd|od|strings|base64|python3?|node|tsx|bat)\b.*(^|[\s'"=/(<])\.env(?!\.local\.example\b)/, "the .env files hold secrets"],
  [/<\s*\S*\.env(?!\.local\.example\b)/, "the .env files hold secrets"],
];

const SECRET_FILE = /(^|\/)\.env(?!\.local\.example$)[^/]*$/;
const OWNED = /(^|\/)\.claude\/(hooks\/|settings\.json$|skills\/|agents\/)/;

function block(reason) {
  process.stderr.write(`Blocked by the project's guard (.claude/hooks/guard.mjs): ${reason}. ${STOP}\n`);
  process.exit(2);
}

let input;
try {
  input = JSON.parse(readFileSync(0, "utf8"));
} catch {
  block("the guard could not read what the tool was about to do");
}

const tool = input?.tool_name;
const args = input?.tool_input ?? {};

if (tool === "Bash") {
  const command = typeof args.command === "string" ? args.command : "";
  for (const part of command.split(/[;&|\n]+/)) {
    for (const [pattern, reason] of SHELL) if (pattern.test(part)) block(reason);
  }
} else {
  const paths = [args.file_path, args.notebook_path, args.path].filter((p) => typeof p === "string");
  for (const p of paths) {
    if (SECRET_FILE.test(p)) block("the .env files hold secrets");
    if (tool !== "Read" && tool !== "Grep" && OWNED.test(p)) block("the reviewer owns .claude/ (hooks, settings, skills and agents)");
  }
  if (tool === "Grep" && typeof args.glob === "string" && /\.env/.test(args.glob) && !/\.env\.local\.example/.test(args.glob)) block("the .env files hold secrets");
}
process.exit(0);
