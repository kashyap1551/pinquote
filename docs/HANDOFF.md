# Handoff

Where the project stands and what comes next. Updated by PQ-06, 2026-12-08.

## Now
- PQ-05d and PQ-05e are merged (pull request #8).
- The owner's live run of 2026-12-08 is made and recorded. Set B **passed** every bar and the PRD's Day 0 bars **passed**; PQ-05's stricter bars **failed**. See `docs/day0/DAY0-RESULTS.md`.
- PQ-06 is **done** on branch `pq-06-look`: the home page and the demo have the approved look, with a Light / Dark / System switch. Its report is `docs/rounds/PQ-06-report.md`.
- The demo's first screen is `src/app/demo/Overview.tsx`; the home page draws the same component as its product picture.
- The extraction prompt is unchanged, hash `f875b9d90771`. It is not tuned any more on these 16 calls.

## Next
1. The reviewer answers "Decide before merging" in the PQ-06 report, then opens and merges the pull request. The owner reads the new DRAFT words.
2. After the merge: **PQ-07, live mode**, in this look: add calls, the gate, the pipeline behind an access code and a daily cap, and the privacy page. PQ-08 puts it online.

`npm run day0 -- --rescore` scores the saved answers again with no call. It needs `day0/`, which git ignores, so it works only where the run was made.
