# Handoff

Where the project stands and what comes next. Updated by PQ-07b, 2026-12-08.

## Now
- PQ-06 is merged (pull request #9): the home page and the demo have the approved look, with a Light / Dark / System switch. The owner approved its new words.
- PQ-07b is **done** on the same branch: GitHub's browser test failed on pull request #10, because a row's customer count could shorten its bar. The count's column now has a fixed width. See the end of the PQ-07 report.
- PQ-07 is **done** on branch `pq-07-bars`: each theme's bar shows the score that ranks it. Its new direction (depth, glow and glass) was **cut** during the round: the owner wants a different design for each product. The report is `docs/rounds/PQ-07-report.md`.
- The owner's live run of 2026-12-08 is recorded. Set B **passed** every bar and the PRD's Day 0 bars **passed**; PQ-05's stricter bars **failed**. See `docs/day0/DAY0-RESULTS.md`.
- The demo's first screen is `src/app/demo/Overview.tsx`; the home page draws the same component as its product picture.
- The extraction prompt is unchanged, hash `f875b9d90771`. It is not tuned any more on these 16 calls.
- `docs/design/new-direction/` holds the app mockups of the cut direction. They are not built. The two website mockups carry the owner's full name and are kept off the repository.

## Next
1. The reviewer merges pull request #10.
2. PQ-08 (`docs/rounds/PQ-08.md`): a score on every row, then Pinquote's own look, "Editorial". It starts at once, without waiting for the merge.
3. Then PQ-09, live mode (add calls, the gate, the pipeline behind an access code and a daily cap, the privacy page), and PQ-10, going online.

`npm run day0 -- --rescore` scores the saved answers again with no call. It needs `day0/`, which git ignores, so it works only where the run was made.
