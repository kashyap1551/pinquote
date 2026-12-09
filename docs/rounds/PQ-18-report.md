# PQ-18 report: a read-only smoke test of the live site, with a verdict

**Status:** DONE

**The verdict, from the last run (2026-12-09, `npm run smoke:live`): SHIP WITH FIXES.** 156 of 158 checks passed. The two that failed are the same finding at two screen sizes: the live site's "Quotes" view does not say what this branch's does (see "The finding"). It is not a fault of the live site; it is the deploy being behind this branch.

Decide before merging:
1. The live site serves `origin/main`, which has PQ-15 but not PQ-16, PQ-17 or PQ-18. The smoke test compares it with a local build of this branch, so it will keep saying SHIP WITH FIXES until PQ-16 is merged and deployed. Merge the pull requests in order, wait for Vercel to deploy `main`, and run `npm run smoke:live` once more from `main` (steps below).
2. GitHub: left to the reviewer.
3. The round's `git merge --no-edit origin/main` step was skipped: the guard blocks `git merge` (CLAUDE.md rule 4). No commit of `origin/main` is missing from this branch (`git log --no-merges HEAD..origin/main` is empty); only its three merge commits are not in this branch's history.

## Parts
| Part | Done | Files changed | Note |
|---|---|---|---|
| A. The decision line | yes | `docs/DECISIONS.md`, `docs/rounds/PQ-18.md`, `docs/rounds/NEXT.md` | one dated line; the round file and NEXT.md are the reviewer's, committed with the round as before |
| B. `npm run smoke:live` | yes | `package.json`, `playwright.smoke.config.ts`, `e2e/live.smoke.ts`, `scripts/smokeLive.ts`, `scripts/smokeVerdict.ts`, `tests/smokeVerdict.test.ts` | below |
| C. If it finds a problem | yes | none | the one finding is a deploy that is behind, not a local fault; no setting touched |
| D. Report and handoff | yes | `docs/rounds/PQ-18-report.md`, `docs/HANDOFF.md` | |

## What `npm run smoke:live` does
- It builds the local production build (the browser tests' own server and settings), then opens, in a headless browser at **1440 by 900** and **390 by 844**, the live site and the local build side by side. It takes about two minutes after the build. It prints each check, then `VERDICT:`; exit 0 only for SHIP.
- **Read only, held by code:** every request to the live site that is not a GET, or is under `/api/`, is stopped by the browser and counted (`stopped`); the check "asked for nothing but pages and files" passed with 0 stopped. Nothing is typed, no access code is entered, no call is sent. Add calls is opened and not used. The checks below call no AI.
- **Pages (13 each, 26 in all):** home; /demo; /demo?view=quotes; /demo?view=brief; /demo?theme= for each of the 7 themes; /add; /privacy.
- **Per page:** (1) status 200 and no console error and no failed or 4xx request to the site's own host; the console messages of other hosts are third-party noise, listed and not counted (none appeared); (4) axe with no serious or critical violation, and no sideways scroll; (5) the page's visible text equals the local build's text at the same size.
- **Core flow (2):** home, then "Try the demo" shows the answer in view; for each of the 7 themes: its quotes open in view with the heading focused, "Show in the call" opens the call with the marked line in view, and "See all" opens the findings panel in view (axe also run with that panel open, for theme 1); Quotes, Brief and Themes each open with their own address and heading in view; a number card (the calls) opens what it counts.
- **Timing (3):** the time to first value, best and worst of three starts, live and local.
- **Screenshots (not in git):** `screenshots/pq-18/` (`desktop-*` and `phone-*` of every page, the call and the findings panel), `verdict.txt`, `results-*.json`.
- **Verdict rule** (`scripts/smokeVerdict.ts`, unit-tested in `tests/smokeVerdict.test.ts`): a failed *blocker* (a page that is not 200, a click that shows nothing in view, the read-only guard) is DO NOT SHIP; a failed *fix* (a console or network error, an axe violation, words that differ from the local build) is SHIP WITH FIXES; a *note* changes nothing.

## Checks
- `npm run verify`: exit 0 (tsc, lint 0 warnings, 29 test files, 446 tests, 0 skipped, build, bundle 91 files).
- `npm run e2e`: not run. No page and no page code changed in this round (only a new script, a new Playwright config, a new `e2e/live.smoke.ts` that `npm run e2e` does not match, and a new unit test); the last full run is PQ-17's, 142 of 142.
- `npm run smoke:live`, last run: 158 checks, 156 passed, 2 failed, SHIP WITH FIXES.

## Each check, pass or fail, with its evidence (last run)
| Check | Desktop 1440 by 900 | Phone 390 by 844 | Evidence |
|---|---|---|---|
| Load: status 200 | 13 of 13 pass | 13 of 13 pass | printed `status 200` per page |
| No console error, no failed request to the site's own host | 13 of 13 pass | 13 of 13 pass | third-party messages ignored: none |
| Axe, no serious or critical violation, no sideways scroll | 13 of 13 pass | 13 of 13 pass | |
| Same words as the local build | 12 of 13 pass; **FAIL: /demo?view=quotes** | 12 of 13 pass; **FAIL: /demo?view=quotes** | below |
| Flow: answer in view; 7 themes x 3 clicks; views; number card | 24 of 24 pass | 24 of 24 pass | |
| Read only: 0 requests stopped | pass | pass | |
| Time to first value | pass (below) | pass (below) | |

**The finding.** On /demo?view=quotes the live page lists the themes closed ("› 2. Automated overdue reminders ...") where this branch's page opens the first theme's quotes at once ("Pain Blocker Bank feed shows duplicate payments ..."). That is PQ-16's change ("Quotes shows a quote at once"). `git diff origin/main HEAD --stat -- src` lists 12 source files that main does not have: the live site is behind by PQ-16. No other page differs: the other 24 of 26 page-and-size pairs have exactly the same words. The screenshot `screenshots/pq-18/phone-demo-quotes.png` shows the live list with no quote.

## Time to first value, live and local
From the home page, one click on "Try the demo", on the same computer; best and worst of three starts, the page's own seconds, a person adds time to read. The live figures include the network.

| | Clicks to the first quote | To the answer, live | To the answer, local | To the first quote, live | To the first quote, local |
|---|---|---|---|---|---|
| 1440 by 900 | 1 | 0.44 to 1.75 s | 0.15 to 0.25 s | 0.45 to 1.76 s | 0.16 to 0.26 s |
| 390 by 844 (phone, emulated) | 2 | 0.46 to 1.94 s | 0.13 to 0.26 s | 0.50 to 1.98 s | 0.17 to 0.29 s |

The local numbers match PQ-16's (0.15 to 0.25 s; 0.21 to 0.35 s). The live site is slower by the network, about 0.3 to 1.7 s, and its worst starts (1.75 s and 1.94 s) came on cold fetches; other runs the same day gave 0.56 to 0.65 s. This is one run of three, from one place: not a load test.

## One thing that did not repeat
The PQ-17 report names a theme click that sometimes moves the page. The smoke test notes it for every run and every click: on the live site, **0 of 7 theme clicks moved the page, at both sizes, in all four runs** (14 clicks per run). It says nothing about the cause.

## Screenshots
`screenshots/pq-18/` (not committed).

## Checker
- **First run: READY.** 0 items MISSED, 1 PARTLY, no quiet shortcut found. The PARTLY: the report said `origin/main` is "contained in this branch", true of its content but not of its history (three merge commits are not ancestors); reworded as above. Its other points, all already in this report: the read-only guard has no break check of its own, light colours only, axe with the findings panel open is run for theme 1 only, the comparison is with this branch's build (assumption 1) and the verdict levels are mine (assumption 2). It ran `npm run verify` (exit 0, 446 tests) and read `screenshots/pq-18/verdict.txt` instead of running the smoke test: 158 checks, 156 passed, 2 failed, SHIP WITH FIXES, as reported.
- **Second run:** not run: nothing MISSED, and the one PARTLY was one sentence of this report.

## Live runs
None. No AI call and no paid call. The network use: 4 full runs of the smoke test (a headless browser opening https://pinquote.vercel.app, GET only, 0 requests stopped), after PQ-17's one empty `POST /api/live` with no code and four page GETs (disclosed in PQ-17's report). No access code was entered; no call was sent.

## New wording (DRAFT)
None. The test's messages are for the builder, not a visitor. The decision line in `docs/DECISIONS.md` is plain English for the owner.

## Assumptions made
1. **The local build is this branch's**, which has PQ-16 and PQ-17 on top of what is live. The round says to compare with "a local `next build` output"; a build of `origin/main` would have said SHIP, hiding that the deploy is behind this branch. I chose to compare with the branch you are about to merge, which is what "what was built is what visitors get" asks.
2. **Verdict levels:** a text difference or an accessibility violation is "fix", a page that does not load or a click that shows nothing is "blocker". The round names the three verdicts, not their rules.
3. **Pages in "every view and every theme":** the demo's three views and its seven themes by address, at both sizes (the three views, plus a theme chosen by clicking, in the flow).
4. **Light colours only** (the headless browser's default); dark colours are covered by the local tests and by `npm run pictures`, not by this run.
5. **The merge step skipped**, as above.
6. **Prose by the file editor:** every document of this round was written with it (CLAUDE.md rule 13).
7. **Four runs, three of them to repair my own faults:** (a) the Themes view's heading is the answer sentence, not "Themes" (my test assumed the wrong text); (b) and (c) my first quote check was wrong on a phone: it waited 1.5 s to learn whether a quote was showing, then found a hidden one; replaced by the on-screen check the local test uses. The live site had nothing to do with them. The last run is the one reported.

## Questions
- For the reviewer: (1) merge PQ-16, PQ-17 and PQ-18, in order. (2) Should the smoke test's word comparison also run against a build of `main`? It would say SHIP now, but it would not tell you that the branch to be merged is not live.
- For the owner, one step at a time (the numbered steps for the "deploy is behind" finding; I touched no Vercel setting):
  1. Ask the reviewer to merge the pull requests for PQ-16, PQ-17 and PQ-18 into `main`, in that order.
  2. In Vercel, open the project `pinquote`, its Deployments list, and check that the newest deployment is "Ready" and built from the latest commit of `main`. If it is not ready or not the latest, wait; if it failed, send the build log to the reviewer.
  3. On your computer, from the latest `main`, run `npm ci` once, then `npm run smoke:live`, and send the printed verdict. It should say SHIP.

## The 4D lines
- **Measured:** AI metrics: none, no AI ran. User metrics (the live site, last run): 156 of 158 checks passed; 26 of 26 page loads returned 200; 0 console errors and 0 failed requests to the site's own host; 0 serious or critical axe violations on 26 pages; the flow checks passed 48 of 48 (24 at each size), and the read-only check passed at both; the words equal the local build's on 24 of 26 page-and-size pairs; time to first value 1 click on a computer (0.44 to 1.75 s live, 0.15 to 0.25 s local) and 2 on a phone (0.46 to 1.94 s live, 0.13 to 0.26 s local).
- **Cut, and why:** no load test, no check of live mode itself (it spends money, and an access code must not be entered), no dark-colour pass, no test of the browser's Back button on the live site (the local tests hold it), and no break check of the read-only guard (see "One failure that would surprise a junior engineer").
- **Left for Deploy** (feedback, monitoring, improvement): the owner's three steps above; run `npm run smoke:live` before every launch; the owner's decision on an access-code request path; the live site's own monitoring (Vercel's, OpenRouter's activity page) stays the owner's.

## Closing lines
- **Out of scope this round:** load testing, any paid call, any write to the live site, the intermittent theme click (PQ-17), and PQ-16's unfixed items.
- **One failure that would surprise a junior engineer:** a smoke test that says SHIP when the page it opened is not the page you built. Comparing the live words with the local build is what made it notice that main lacks PQ-16; a test that only checked "status 200, no errors, axe clean" would have said SHIP while the Quotes view was a different product. Also: the read-only guard has no break check of its own (I did not make the browser attempt a POST to see it stopped), only the evidence of 0 requests stopped in four runs.
- **Predicted against actual:** none predicted.
- **Did we solve the right problem?** Yes: before launch the owner can now learn in two minutes whether visitors get what was built, and the first run already found that they do not yet.
