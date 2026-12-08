# Handoff

Where the project stands and what comes next. Updated by PQ-05d, 2026-12-08.

## Now
- PQ-05b and PQ-05c are merged (pull request #7).
- The owner's live run of 2026-12-08 is made and recorded. Set B **passed** every bar and the PRD's Day 0 bars **passed**; PQ-05's stricter bars **failed**. See `docs/day0/DAY0-RESULTS.md`.
- PQ-05d is **done** on branch `pq-05d-results` and waits for the reviewer. Summaries now go through a pronoun gate in code. Its report is `docs/rounds/PQ-05d-report.md`.
- The extraction prompt is unchanged, hash `f875b9d90771`. It is not tuned any more on these 16 calls.

## Next
1. The reviewer reads "Decide before merging" in the report (one demo sentence comes out wrong), then opens and merges the pull request.
2. Suggested round: **PQ-06, the new look** (`docs/design/`, Pinquote's violet accent), with the demo data only. `docs/design/` is not committed yet.

`npm run day0 -- --rescore` scores the saved answers again with no call. It needs `day0/`, which git ignores, so it works only where the run was made.
