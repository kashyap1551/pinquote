# Handoff

Where the project stands and what comes next. Updated by PQ-21, 2026-12-09.

## Now
- PQ-21 is on branch `pq-21-live-check`, on top of `main` (PQ-20 merged): the live site walked by hand at 1280 by 800 and 390 by 844 (`scripts/launchWalk.ts`, run by hand, not part of `verify`; its screenshots are in `private/live-check/`, git-ignored). `npm run smoke:live` said SHIP (158 of 158). Three findings fixed: a pasted link had no preview (now Open Graph and Twitter tags and a 1200 by 630 picture, `src/app/opengraph-image.jpg`, made by `scripts/previewPicture.ts`), the tab had no icon (`src/app/icon.svg`), and the page that adds calls asked for the access code only at its last field (one new DRAFT sentence, row 30 of `docs/WORDS-TO-APPROVE.md`, said first with a link to the demo). Listed, not fixed: `docs/rounds/PQ-21-report.md`. **Redo the preview picture** if the home page changes (`npx tsx scripts/previewPicture.ts`), since it is a photograph of the page.
- PQ-18 is on branch `pq-18-live-smoke`, on top of PQ-17: `npm run smoke:live`, a read-only walk of a headless browser over https://pinquote.vercel.app (no access code, no call, GET only), beside the local build. **Run it before every launch**, from the latest `main` after `npm ci`: it takes about two minutes after the build, prints each check and ends in SHIP, SHIP WITH FIXES or DO NOT SHIP (exit 0 only for SHIP); screenshots and `verdict.txt` go to `screenshots/pq-18/`. Its first verdict, 2026-12-09, is **SHIP WITH FIXES**: the live site serves `main` (PQ-15) and lacks PQ-16, so its Quotes view differs. The owner's three steps are in `docs/rounds/PQ-18-report.md`.
- PQ-17 is on branch `pq-17-readme`, on top of PQ-16: the README read sentence by sentence against the code and the live site, retaken pictures of the in-place demo (`npm run pictures`, `docs/pictures/`, all under 300 KB, light and dark, computer and phone), `tests/readme.test.ts` (links, alt text, picture size), and a case study draft in `private/CASE-STUDY-DRAFT.md` (not committed; its top block lists what the owner must check). **The README and its new sentences are DRAFT** until the owner approves them (`docs/rounds/PQ-17-report.md`). **One browser test is intermittent** (`e2e/inplace.e2e.ts`, a theme click, the page jumps to its lowest point in about 1 of 5 runs; cause not found): see the report; a fix round should log what scrolls.
- PQ-16 is on branch `pq-16-qa-kit`, on top of PQ-15: a sweep that clicks every control (`e2e/sweep.e2e.ts`: 0 dead clicks, 0 targets under 40 px), three honest messages where an AI step had read as "no problems" (3 new DRAFT sentences, rows 27 to 29), the polish rules, and the time to first value (1 click, under 0.3 s on a computer; 2 clicks on a phone). **The QA kit is not yet in `.claude/`:** the reviewer copies it (`docs/rounds/PQ-16-report.md`, decide 1). The browser tests now take about 7 minutes, and CI's limit is 30.
- PQ-15 is on branch `pq-15-in-place`, on top of PQ-14: a theme, a menu item or a number card shows its result in place, and 5 new sentences are DRAFT (rows 22 to 26 of `docs/WORDS-TO-APPROVE.md`). One choice waits: where "See all" sits (`docs/rounds/PQ-15-report.md`).
- PQ-14 is on branch `pq-14-approved`, on top of PQ-13: 111 of 132 listed sentences are approved. **21 rows of `docs/WORDS-TO-APPROVE.md` wait for the owner to say whether the approval of 2026-12-09 meant them too** (`docs/rounds/PQ-14-report.md`). The README is not approved yet.
- Pinquote is **online** at https://pinquote.vercel.app, and live mode is **on**, behind an access code. The owner's test on the site gave themes from one invented call.
- PQ-09 to PQ-12 are **merged** (#12 and #13).
- PQ-13 is **done** on branch `pq-13-live-on`: the records, the live results file, why the top three differ, and the README. See `docs/rounds/PQ-13-report.md`.
- The owner's live check of 2026-12-09 01:09 UTC **passed** ($0.0043): `docs/day0/LIVE-CHECK-RESULTS.md`. Its top three themes differed from the key's because the model rated two churn risks major where the key says blocker: `docs/day0/RANKING-GAP.md`. Nothing was changed for it.
- The extraction prompt is unchanged, hash `f875b9d90771`. It is not tuned any more on these 16 calls. The "Ask" prompt's hash is `840e3653f011`.
- The owner's live run of 2026-12-08 on Groq is recorded. Set B **passed** every bar and the PRD's Day 0 bars **passed**; PQ-05's stricter bars **failed**. See `docs/day0/DAY0-RESULTS.md`. The demo still holds run 2's saved answers.
- One sentence of PQ-08's part A, under CLAUDE.md rule 3, was refused by the permission check; the owner adds it themselves if they want it.

## Before a push that touches the interface
Follow `docs/qa-kit/click-path-audit.md` for the pages you changed (PQ-16).

## Next
About 36 hours remain from 2026-12-09 (docs/DECISIONS.md).
1. The reviewer opens and merges the pull requests, PQ-13, PQ-14, PQ-15, PQ-16 and then PQ-17, and decides whether code should weigh a churn risk as a blocker (`docs/day0/RANKING-GAP.md`).
2. The owner watches OpenRouter's activity page for live use, and, if not done yet, reads the live check's "Ask" answer against its quotes.
3. The owner answers `docs/WORDS-TO-APPROVE.md` (30 rows), reads the README and the case study draft in `private/` (settle the block at its top before anything is published), and looks at the demo on a phone and a computer.
4. Asked for by the PRD or the PR/FAQ and not built: a PDF of the brief, .vtt and .srt uploads, company-size and role filters, a refusal of other languages, a feedback email link, the user metrics, the narrow graders. `npm run eval` names a script that does not exist.

`npm run day0 -- --rescore` scores the saved answers again with no call. It needs `day0/`, which git ignores, so it works only where the run was made.
