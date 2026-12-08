# Handoff

Where the project stands and what comes next. Updated by PQ-11, 2026-12-08.

## Now
- PQ-11 is **done but for one item** on branch `pq-11-online` (from `pq-10-feedback`): `docs/DEPLOY.md` (the owner's steps to go online), a new `README.md` with three pictures in `docs/pictures/`, the "not found" and "something went wrong" pages, and a test that nothing served holds a secret's value. The case study draft is in `private/`. Left for the owner: `.env.local.example`. See `docs/rounds/PQ-11-report.md`.
- PQ-10 is **done** on branch `pq-10-feedback`: "This is wrong" on every finding, and "Ask your customers" with its gate in `src/lib/ask/gate.ts`. PQ-09 is **done** on branch `pq-09-live`: live mode.
- Live mode and "Ask" are **switched off**: they run only with `LIVE_MODE=on`, an `ACCESS_CODE` and an `OPENROUTER_API_KEY`, and none is set. Nothing has met the real OpenRouter yet.
- Live mode's code: the door is `src/lib/live/handler.ts`, the reading is `src/lib/live/pipeline.ts`, the provider is `src/lib/ai/openrouter.ts`, the browser's side is `src/live/`.
- The extraction prompt is unchanged, hash `f875b9d90771`. It is not tuned any more on these 16 calls. The "Ask" prompt's hash is `840e3653f011`.
- The owner's live run of 2026-12-08 is recorded. Set B **passed** every bar and the PRD's Day 0 bars **passed**; PQ-05's stricter bars **failed**. See `docs/day0/DAY0-RESULTS.md`. The demo still holds run 2's saved answers.
- One sentence of PQ-08's part A, under CLAUDE.md rule 3, was refused by the permission check; the owner adds it themselves if they want it.

## Next
1. The reviewer opens and merges the pull requests in order: PQ-09's, PQ-10's, then PQ-11's. #10 and #11 are merged.
2. The owner puts the demo online (stage 1 of `docs/DEPLOY.md`).
3. **A round is needed before live mode:** a command for the live check on the invented calls through OpenRouter, compared with Day 0's bars, "Ask" included. `npm run eval` names a script that does not exist.
4. Asked for by the PRD or the PR/FAQ and not built: a PDF of the brief, .vtt and .srt uploads, company-size and role filters, a refusal of other languages, a feedback email link, the user metrics, the narrow graders.

`npm run day0 -- --rescore` scores the saved answers again with no call. It needs `day0/`, which git ignores, so it works only where the run was made.
