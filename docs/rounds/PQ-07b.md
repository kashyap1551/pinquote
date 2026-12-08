# PQ-07b: One track for every row (GitHub's browser test found it)

Written by the reviewer, 2026-12-08. A short fix on the PQ-07 branch, before pull request #10 is merged.

**Before you start**
- Run `git fetch origin && git switch pq-07-bars && git pull --ff-only`.
- **No AI call.** No package installed. Never read `.env*`.
- Commit by named files, with messages starting "PQ-07b". Push to `pq-07-bars`; do not merge.

**Done when:**
- Every theme row's bar sits in a track of the same width, whatever the labels and whatever the fonts.
- The browser test of PQ-07 passes on GitHub, unchanged.
- `npm run verify` and `npm run e2e` exit 0, both GitHub e2e jobs are green, and the report section is written.

## A. Record (one dated line in `docs/DECISIONS.md`)

**GitHub's e2e failed on pull request #10.**
- On the runner's Linux fonts, the bar for "Automated overdue reminders" was 2.46 px off its score (the limit is 1 px).
- This is the failure the PQ-07 report predicted: each row is its own grid, so a wider label makes a shorter track.
- The test was right and the layout was wrong. The test stays as it is.

## B. The fix (test first)

1. **A new browser test, first:**
   - Every `[data-bar]` track has the same width, within 0.5 px.
   - It runs on a computer and a phone, with no filter and with the Pro filter.
   - It also runs with one theme name made very long, so that it fails on any font, the Mac's included. See it fail before the fix.
2. **The fix:** all rows share one track.
   - Use one grid for the list, with each row as a subgrid, or a label column whose width does not depend on its text. Choose one and say why.
   - Long names wrap. They are never cut off.
3. **The home page's picture** of the demo uses the same component. Check it, and remake it if it changes.

## C. Checks

- **Break check** (seen red, then restored): give one row its own grid again. The new test fails on your Mac.
- `npm run verify` and `npm run e2e` exit 0.
- Push, then wait until both e2e jobs (push and pull request) on GitHub pass.

## D. Report: a section "PQ-07b" at the end of `docs/rounds/PQ-07-report.md`

- **Contents:**
  - what changed
  - which fix you chose, and why
  - the new test's result before and after
- **The 4D lines:** Measured; Cut and why; Left for Deploy.
- **Closing:**
  - out of scope
  - a failure that would surprise a junior engineer
  - did we solve the right problem
- Update `docs/HANDOFF.md`.

**Then go straight on to `docs/rounds/PQ-08.md`** in the same session. Do not wait for #10 to be merged.

## Not in this round

The Editorial look (PQ-08), any new words, live mode.
