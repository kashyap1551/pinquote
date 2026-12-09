# PQ-14 report: the word approvals of 2026-12-09, applied to rows 1 to 90

**Status:** DONE for rows 1 to 90. **Rows 91 to 111 wait for one word from the owner** (below). No AI call, no package, no `.env*` file read.

## Decide before merging

1. **Were rows 91 to 111 approved too?** The round file says the owner approved "every remaining row" and numbers them "rows 1 to 90", but the list held **111** (132 first listed, less the 21 approved earlier). Only rows 1 to 90 were marked, since both readings include them. If all were meant, the last 21 move to the approved list in a minute.

The 21 left are: the four sentences of "Ask your customers" from "Looking through the quotes." to the count of sentences left out, the demo's three example questions with their answers, and the two pages for trouble. They are rows 1 to 21 of `docs/WORDS-TO-APPROVE.md` now.

## What changed
| Part | Done | Files changed | Note |
|---|---|---|---|
| A. The approvals | yes | `docs/DECISIONS.md`, with `docs/rounds/PQ-14.md` and `docs/rounds/NEXT.md` (the reviewer's) | One dated line, which also records the numbering gap. `NEXT.md` names PQ-15 and PQ-16, whose files are committed in their own rounds. |
| B. Apply them | partly, by choice | `docs/WORDS-TO-APPROVE.md`, `tests/fixtures/approved-words.json` | 90 sentences copied exactly by a script; 21 rows left, renumbered from 1 as the words test needs. |
| C. Checks and report | yes | this file, `docs/HANDOFF.md` | |

## What is still DRAFT, and why
- **The 21 rows above:** the numbering gap.
- **`README.md`, all of it:** the round file says it is not approved yet.
- Your last round (PQ-13) added no sentence to a page of the site, so the list gained none.

## Checks
- `npm run verify`: exit 0, 428 tests passed, 0 skipped.
- `npm run e2e`: exit 0, 76 passed.
- GitHub: left to the reviewer.

## Screenshots
None: no page changed.

## Checker
- First run: **NOT READY**, one item PARTLY (B.1: 21 rows not marked). It found the 90 moved sentences exact and in order, and read "90" as 111 less 21 taken off twice, so all rows were probably meant; that is an inference, so they stay DRAFT. Its small points (the file table, a missing "Noticed" note, the handoff's next step) are fixed.
- Second run: **NOT READY** for the same one item, which only the owner can close. Nothing else was open.

## Live runs
None.

## New wording (DRAFT)
None on any page.

## Assumptions made
- **Rows 1 to 90 only** (see above): the reversible choice, and it claims no approval that may not have been given.
- **`git merge --no-edit origin/main` was not run:** the project's guard blocks merging. `origin/main` was at `55a0682`, which `pq-13-live-on` already holds, so the merge would have changed nothing.

## Noticed, not fixed
- Comments that say "DRAFT wording" still sit above some sentences that are now approved (`src/lib/transcript/gate.ts`, `parse.ts`, `redact.ts`). The record of approval is the fixture and `docs/DECISIONS.md`.

## Commands skipped
- `git merge --no-edit origin/main`, blocked by the guard, with nothing to merge.

## Questions
- For the reviewer:
  1. The round files ask for `git merge --no-edit origin/main`, which the guard blocks. Leave the step out, or have the guard allow it?
- For the owner, one step at a time:
  1. Did your approval of 2026-12-09 include rows 1 to 21 of `docs/WORDS-TO-APPROVE.md` as it reads now?

## The 4D lines
- **Measured:** AI metrics: none, no AI ran. User metrics: none. 111 of the 132 listed sentences are now approved.
- **Cut, and why:** marking the last 21 rows, until the owner confirms.
- **Left for Deploy** (feedback, monitoring, improvement): the owner's reading of the README; watching OpenRouter's activity page for live use.

## Closing lines
- **Out of scope this round:** changing any sentence, approving the README.
- **One failure that would surprise a junior engineer:** renumbering a list after part of it is approved makes "rows 1 to 90" mean something different a few minutes later.
- **Predicted against actual** (when the round file predicted a number): the round file gave 90 rows; the list held 111.
- **Did we solve the right problem?** For 90 of the rows, yes; the other 21 need the owner's word, not code.
