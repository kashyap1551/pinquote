# Handoff

Refreshed 2026-12-17. Read `CLAUDE.md` first; "next" means the round skill.

## Branches
- `main` = origin/main `02e6a52`: pull requests up to #34, so PQ-00 to PQ-52. The live site https://pinquote.vercel.app deploys `main` only.
- **Waiting for the reviewer, no pull request opened yet (`gh` is not installed):** `pq-53-polish` (PQ-53) and `pq-54-docs` (PQ-54), which is built on `pq-53-polish`, so merging it brings both.

## Done on 17 December
- PQ-53: every footer says the site is still being built; the landing has an "Add calls" button and the note that the demo needs no code; every page checked at both widths, no dead end. Words approved by the reviewer (an AI). verify 671 tests; browser 344 passed, 2 skipped.
- PQ-54: README matches the product (first picture now `desktop-home.png`); this file; `private/INTERVIEW-NOTES.md`.

## Waiting
- **Reviewer:** merge PQ-53 and PQ-54. Read `docs/WORDS-TO-APPROVE.md`: PQ-49 rows 1 to 18 and README R1 to R3 (**still DRAFT**), and README R4, R5 (PQ-54, DRAFT). Remake `docs/pictures/showcase/mockup.jpg` (no longer in the README; it shows the screens from before PQ-50).
- **Owner, only after the PQ-49 words are approved:** set `SPEC_ZDR=on` in Vercel and redeploy. **It stays off until then.** Before it: `npm run eval -- --spec-zdr --dry`, then, typed by you, `PINQUOTE_LIVE_GO=yes npm run eval -- --spec-zdr` (at most $0.05).
- **Owner, any time:** `PINQUOTE_LIVE_GO=yes npm run eval -- --site` (about $0.05; asks for the access code); the user test in `private/PQ-45-user-test/` (no results yet).
- **Open gap:** on a phone the demo shows "Add calls" only inside its Menu.

## Standing rules
1. No paid or AI call without the owner's go word; never set `PINQUOTE_LIVE_GO`; never handle the access code. Tests never call the network.
2. Never read, print or copy `.env*` or keys.
3. Commit email `257561071+kashyap1551@users.noreply.github.com`; message starts with the round id.
4. Visitor words stay DRAFT until approved; drafts wait in `private/`.
5. Never merge, never push to `main`, never install a package (name the command), never edit `.claude/`. After a refusal, ask.
6. Public repo: invented data only. Quotes found by code; counts by code.
7. `set -o pipefail; npm run verify`, commit only on exit 0. Browser tests on their own port: `PINQUOTE_E2E_PORT=3411 npx playwright test` (about 25 minutes). Every round ends with a report.

## Next round
None written. Wait for the owner or reviewer.
