# Handoff

Where the project stands and what comes next. Updated by PQ-10, 2026-12-08.

## Now
- PQ-10 is **done** on branch `pq-10-feedback` (from `pq-09-live`): "This is wrong" on every finding, kept and exported in the browser only; "Ask your customers", with its gate in `src/lib/ask/gate.ts` and three prepared answers on the demo; the quote wall takes four customers. See `docs/rounds/PQ-10-report.md`.
- PQ-09 is **done** on branch `pq-09-live`: live mode, part 1. A visitor adds calls on `/add`, sees exactly what would be sent, and gets ranked themes; `/privacy` says what happens.
- Live mode and "Ask" are **switched off**: they run only with `LIVE_MODE=on`, an `ACCESS_CODE` and an `OPENROUTER_API_KEY`, and none is set. Nothing has met the real OpenRouter yet.
- Live mode's code: the door is `src/lib/live/handler.ts`, the reading is `src/lib/live/pipeline.ts`, the provider is `src/lib/ai/openrouter.ts`, the browser's side is `src/live/`.
- The extraction prompt is unchanged, hash `f875b9d90771`. It is not tuned any more on these 16 calls. The "Ask" prompt's hash is `840e3653f011`.
- The owner's live run of 2026-12-08 is recorded. Set B **passed** every bar and the PRD's Day 0 bars **passed**; PQ-05's stricter bars **failed**. See `docs/day0/DAY0-RESULTS.md`.
- One sentence of PQ-08's part A, under CLAUDE.md rule 3, was refused by the permission check; the owner adds it themselves if they want it.

## Next
1. The reviewer opens and merges the pull requests in order: PQ-09's, then PQ-10's. #10 and #11 are merged.
2. `docs/rounds/NEXT.md` gives the order: PQ-11 (ready to go online).
3. Before live mode is switched on, the owner types one live check on the invented calls through OpenRouter, compared with Day 0's bars, "Ask" included.

`npm run day0 -- --rescore` scores the saved answers again with no call. It needs `day0/`, which git ignores, so it works only where the run was made.
