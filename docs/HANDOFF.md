# Handoff

Where the project stands and what comes next. Updated by PQ-09, 2026-12-08.

## Now
- PQ-09 is **done** on branch `pq-09-live` (from `pq-08-editorial`): live mode, part 1. A visitor adds calls on `/add`, sees exactly what would be sent, and gets ranked themes in the demo's look; `/privacy` says what happens. It is **switched off**: it runs only with `LIVE_MODE=on`, an `ACCESS_CODE` and an `OPENROUTER_API_KEY`, and none is set. Nothing has met the real OpenRouter yet. See `docs/rounds/PQ-09-report.md`.
- Live mode's code: the door is `src/lib/live/handler.ts`, the reading is `src/lib/live/pipeline.ts`, the provider is `src/lib/ai/openrouter.ts`, the browser's side is `src/live/`.
- PQ-08 is **done** on branch `pq-08-editorial`: every theme row says its score, and the home page and the demo have Pinquote's own "Editorial" look (`docs/design/own-look/`). The home page is always dark; it is drawn by `src/app/Site.tsx`.
- One sentence of PQ-08's part A, under CLAUDE.md rule 3, was refused by the permission check; the PQ-08 report quotes it for the owner.
- PQ-07 and PQ-07b are done on `pq-07-bars`: each theme's bar shows the score that ranks it.
- The owner's live run of 2026-12-08 is recorded. Set B **passed** every bar and the PRD's Day 0 bars **passed**; PQ-05's stricter bars **failed**. See `docs/day0/DAY0-RESULTS.md`.
- The extraction prompt is unchanged, hash `f875b9d90771`. It is not tuned any more on these 16 calls.

## Next
1. The reviewer merges the open pull requests in order: #10, then PQ-08's, then PQ-09's.
2. `docs/rounds/NEXT.md` gives the order: PQ-10 ("This is wrong" and "Ask your customers"), then PQ-11 (ready to go online).
3. Before live mode is switched on, the owner types one live check on the invented calls through OpenRouter, and it is compared with Day 0's bars.

`npm run day0 -- --rescore` scores the saved answers again with no call. It needs `day0/`, which git ignores, so it works only where the run was made.
