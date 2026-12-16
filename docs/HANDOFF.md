# Handoff

Refreshed 2026-12-17 for a fresh session with no chat history. Read `CLAUDE.md` first; "next" means the round skill.

## Branches
- `main` = origin/main `daee7a0`: pull requests up to #32, so PQ-00 to PQ-49. The live site https://pinquote.vercel.app deploys `main` only.
- Open: `pq-50-quotes`, **pull request #33, waiting for the reviewer to merge**. It holds PQ-50 and PQ-51 on top of `main`. Delete no branch.

## Done on 16 December
- PQ-41 walk issues fixed. PQ-42: Voxtral passed 12 hard recordings ($0.057). PQ-43: `SPEC_ZDR` switch; live check passed ($0.0013, Google answered).
- PQ-44 numbers traced. PQ-45 user-test kit. PQ-46 three green runs. PQ-47 words approved by the reviewer (an AI).
- PQ-49 (merged): privacy words for the spec step on zero retention, behind the switch, DRAFT; Google and Amazon pages quoted (`docs/day0/PQ-49-VENDOR-PAGES.md`).
- PQ-50 (PR #33): joined quotes shown in parts, one top menu, a shared footer. PQ-51 (PR #33): two PQ-50 words approved.
- Interview demo script: `private/DEMO-SCRIPT.md`.

## Waiting
- **Reviewer:** merge PR #33. Read `docs/WORDS-TO-APPROVE.md` rows 1 to 18 and README sentences R1 to R3 (PQ-49): **still DRAFT**.
- **Owner, only after those are approved:** set `SPEC_ZDR=on` in Vercel and redeploy. **It stays off until then.** Before: `npm run eval -- --spec-zdr --dry`, then, typed by you, `PINQUOTE_LIVE_GO=yes npm run eval -- --spec-zdr` (at most $0.05).
- **Owner, any time:** `PINQUOTE_LIVE_GO=yes npm run eval -- --site` (about $0.05; asks for the access code); the user test in `private/PQ-45-user-test/`; `docs/rounds/PQ-44-report.md` (three points on the case study).
- **Builder:** nothing open.

## Standing rules
1. No paid or AI call without the owner's go word; never set `PINQUOTE_LIVE_GO`; never handle the access code. Tests never call the network.
2. Never read, print or copy `.env*` or keys.
3. Commit email `257561071+kashyap1551@users.noreply.github.com`; message starts with the round id.
4. Visitor words stay DRAFT until approved (the reviewer may approve at the owner's request; records say so). Drafts wait in `private/`.
5. Never merge, never push to `main`, never install a package (name the command), never edit `.claude/`. After a refusal, ask.
6. Public repo: invented data only. Quotes found by code; counts by code.
7. `set -o pipefail; npm run verify`, commit only on exit 0. Browser tests on their own port: `PINQUOTE_E2E_PORT=3411 npx playwright test`. Every round ends with a report: measured, cut, left for Deploy.

## Next round
PQ-52, when the owner or reviewer sends it.
