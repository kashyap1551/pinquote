# Handoff

Where the project stands and what comes next. Updated by PQ-05c, 2026-12-08.

## Now
- PQ-05 is merged (pull request #6).
- PQ-05b is **done** on branch `pq-05b-set-b`, finished by PQ-05c, and waits for the reviewer. `npm run day0` now also reads set B (four new held-out calls) and scores it apart. Its report is `docs/rounds/PQ-05b-report.md`.
- The extraction prompt is unchanged, hash `f875b9d90771`. No live run has been made with it.

## Next
1. The reviewer opens and merges the pull request.
2. **Then** the owner's live run: `git switch main && git pull --ff-only`, then `PINQUOTE_LIVE_GO=yes npm run day0`. 17 calls, up to about 17 minutes, $0.
3. The reviewer reads set B's section first, then the twelve's bars, in `docs/day0/DAY0-RESULTS.md`.

If a bar fails, nothing is tuned on the held-out calls or on set B: the reviewer decides the next step. The new look is PQ-06.
