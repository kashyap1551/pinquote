# Handoff

Where the project stands and what comes next. Updated by PQ-07, 2026-12-08.

## Now
- PQ-06 is merged (pull request #9): the home page and the demo have the approved look, with a Light / Dark / System switch. The owner approved its new words.
- PQ-07 is **done** on branch `pq-07-bars`: each theme's bar shows the score that ranks it. Its new direction (depth, glow and glass) was **cut** during the round: the owner wants a different design for each product. The report is `docs/rounds/PQ-07-report.md`.
- The owner's live run of 2026-12-08 is recorded. Set B **passed** every bar and the PRD's Day 0 bars **passed**; PQ-05's stricter bars **failed**. See `docs/day0/DAY0-RESULTS.md`.
- The demo's first screen is `src/app/demo/Overview.tsx`; the home page draws the same component as its product picture.
- The extraction prompt is unchanged, hash `f875b9d90771`. It is not tuned any more on these 16 calls.
- `docs/design/new-direction/` holds the app mockups of the cut direction. They are not built. The two website mockups carry the owner's full name and are kept off the repository.

## Next
1. The reviewer answers "Decide before merging" in the PQ-07 report, then opens and merges the pull request.
2. The reviewer's next round brings Pinquote's own design.
3. Live mode (add calls, the gate, the pipeline behind an access code and a daily cap, the privacy page) and going online follow. The records had them as PQ-08 and PQ-09; the reviewer gives the numbers.

`npm run day0 -- --rescore` scores the saved answers again with no call. It needs `day0/`, which git ignores, so it works only where the run was made.
