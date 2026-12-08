# Pinquote — project rules for Claude Code

Pinquote turns customer call transcripts into an evidence-backed roadmap: findings with the customer's exact words and line numbers (checked by code), themes ranked by how many distinct customers raised them, segment filters, questions answered only from quotes, and a one-page brief. For product managers anywhere.

Read these before any work:
- docs/PRFAQ.md: what we are building and why
- docs/PRD.md: the requirements (4D), the bars and the cut order
- docs/AUTOPILOT.md: how rounds run

**When the owner types "next", use the round skill (`.claude/skills/round/SKILL.md`). docs/AUTOPILOT.md describes the loop.**

Rules that always apply:
1. Never read, print or copy `.env*` files or keys. Code reads secrets from `process.env` at run time only.
2. Commits use the email 257561071+kashyap1551@users.noreply.github.com and the message starts with the round id, for example "PQ-01: ...".
3. The repository is public. Commit no real personal data and no real transcripts: every transcript in the repository is invented and says so.
4. Never merge pull requests and never push to `main` after PQ-00. The reviewer merges.
5. Never install, update or remove a package. If one is needed, stop and name the exact command for the owner.
6. Tests never call the network or the AI. Live calls happen only in `npm run day0` and `npm run eval`, typed by the owner, and each prints its tokens, time and cost estimate. A real run needs `PINQUOTE_LIVE_GO=yes`; never set it yourself.
7. Every shown quote was found by code in its transcript; every count is computed by code. The AI never counts.
8. Only the customer's words are findings; the interviewer's words never are.
9. Words a user will see are plain English, sentence case, no emoji, and marked DRAFT in the round report until the owner approves them.
10. A document waiting for the owner's approval lives in `private/` (git ignores it) until he approves it in chat.
11. Every round report follows the 4D habit: what was measured (AI metrics apart from user metrics), what was cut and why, and what is left for Deploy (feedback, monitoring, improvement).
12. Never edit `.claude/settings.json`, `.claude/hooks/`, `.claude/skills/` or `.claude/agents/`: the reviewer owns them, and the guard enforces it.
13. Write prose into files with the file editor, not through a shell command. The guard reads a command's whole text, quoted words included, so a command that quotes a blocked command is blocked too.

## How to write code here
1. Before writing code, take the first step that works: does it need to exist at all; is it already in this code; does the platform do it; does an installed package do it; can it be one line; only then the least code that works, with one small test when it has logic.
2. Touch only what the round asks. Every changed line traces to an item of the round file. Name other problems in the report; do not fix them.
3. Never cut input checks, data-loss handling, security or accessibility to make code smaller.
4. A known shortcut gets a comment: `shortcut: <its limit>, <when to upgrade>`.
5. Every step ends on a check you can run.
