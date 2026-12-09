# Handoff

Where the project stands and what comes next. Updated by PQ-12, 2026-12-09.

## Now
- PQ-09, PQ-10 and PQ-11 are **merged** (#12): live mode, "This is wrong", "Ask your customers", the deploy steps, the README and the error pages.
- PQ-12 is **done** on branch `pq-12-live-check`: `npm run live-check` (the code is `src/lib/day0/liveCheck.ts`) and `docs/WORDS-TO-APPROVE.md`. See `docs/rounds/PQ-12-report.md`.
- Live mode and "Ask" are **switched off**: they run only with `LIVE_MODE=on`, an `ACCESS_CODE` and an `OPENROUTER_API_KEY`.
- The live check was run for real on 2026-12-09 at 01:09 UTC and **passed** ($0.0043). The builder did not start it; the owner is to confirm. Its results, `docs/day0/LIVE-CHECK-RESULTS.md`, are on the owner's computer and not committed. The top three themes differed from the key's (no bar).
- The extraction prompt is unchanged, hash `f875b9d90771`. It is not tuned any more on these 16 calls. The "Ask" prompt's hash is `840e3653f011`.
- The owner's live run of 2026-12-08 on Groq is recorded. Set B **passed** every bar and the PRD's Day 0 bars **passed**; PQ-05's stricter bars **failed**. See `docs/day0/DAY0-RESULTS.md`. The demo still holds run 2's saved answers.
- One sentence of PQ-08's part A, under CLAUDE.md rule 3, was refused by the permission check; the owner adds it themselves if they want it.

## Next
About 36 hours remain from 2026-12-09 (docs/DECISIONS.md).
1. The reviewer opens and merges PQ-12's pull request.
2. The owner puts the site and the demo online (stage 1 of `docs/DEPLOY.md`), with no AI.
3. The owner confirms the live run, reads its "Ask" answer against its quotes, and goes on with stage 2 of `docs/DEPLOY.md`.
4. The owner answers `docs/WORDS-TO-APPROVE.md`.
5. Asked for by the PRD or the PR/FAQ and not built: a PDF of the brief, .vtt and .srt uploads, company-size and role filters, a refusal of other languages, a feedback email link, the user metrics, the narrow graders. `npm run eval` names a script that does not exist.

`npm run day0 -- --rescore` scores the saved answers again with no call. It needs `day0/`, which git ignores, so it works only where the run was made.
