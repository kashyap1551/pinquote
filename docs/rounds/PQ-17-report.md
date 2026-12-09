# PQ-17 report: the README read against the code and the live site, new pictures of the in-place demo, and the case study draft

**Status:** DONE

Decide before merging (details under Questions):
1. The README and its new sentences are DRAFT; the owner has not approved them.
2. The pictures are JPEGs, not PNGs, to stay under 300 KB.
3. The round file's `git merge --no-edit origin/main` step was skipped: the guard blocks `git merge`, and `origin/main` is already contained in this branch.
4. GitHub: left to the reviewer.
5. One browser test failed intermittently (see "The intermittent failure"); the cause is not found.

## Parts
| Part | Done | Files changed | Note |
|---|---|---|---|
| A. The decision line | yes | `docs/DECISIONS.md`, `docs/rounds/PQ-17.md` | one dated line |
| B1. Every README sentence read against code, records and the live site | yes | `README.md` | list below |
| B2. The top of the README in order | yes | `README.md` | what and for whom, live link, demo link, a picture, time to first value |
| B3. Pictures retaken | yes | `e2e/pictures.shot.ts`, `playwright.pictures.config.ts`, `package.json` (script `pictures`), `docs/pictures/*.jpg` (8 new), 3 old PNGs removed | no screenshot script existed, so one was written; invented data only |
| B4. Test counts and results with their date | yes | `README.md` | Day 0 figures dated 2026-12-08; the checks of today below |
| B5. Known limits | yes | `README.md` | new "Known limits" section; "Not built yet" kept as it was |
| B6. "Built with Claude Code" line | yes | `README.md` | DRAFT, below |
| C. Case study draft | yes | `private/CASE-STUDY-DRAFT.md` (git ignores it, not committed) | today's changes of mind, measured numbers, 12 items for the owner at its top |
| D. Link check, picture and alt-text test, break check | yes | `tests/readme.test.ts` | break checks below |
| E. This report and the handoff | yes | `docs/rounds/PQ-17-report.md`, `docs/HANDOFF.md` | |

## The README read sentence by sentence (B1)
No sentence was plainly false. What the reading found:
1. **Vague, and not checkable:** "behind an access code that is given on request". The README names no way to ask. Now: "behind an access code that the owner gives out; this page names no way to ask for one", and live mode being on is stated with its check (2026-12-09, a request with no code is refused with 401; no AI was called).
2. **Out of date:** the three pictures showed the old demo (a click on a theme jumped down the page) and `home.png` was 484 KB, over the bar. Replaced by eight new JPEGs of the in-place demo; the three PNGs are removed.
3. **Out of date:** "The demo" did not say that everything opens in place. Now it does (PQ-15).
4. **No date beside figures:** the Day 0 table. Now "the third run, 2026-12-08", linked to `docs/day0/DAY0-RESULTS.md`. Every figure in both tables was checked against `docs/day0/DAY0-RESULTS.md` and `docs/day0/LIVE-CHECK-RESULTS.md`: they match.
5. **Missing:** who it is for ("a product manager"), the live link at the top, and time to first value. Added.
6. **Limits not stated:** the ranking gap, the model's judgement of kind and severity, in-memory daily cap, results kept in one browser. Added under "Known limits". Nothing that was still true was removed.
7. **Checked true, unchanged:** the four kinds of finding, the limit of 12 calls, `.txt` uploads only, the run commands (`npm run day0 -- --dry`), the privacy bullets (zero-data-retention providers; the server's log lines hold counts only), the live check's figures and cost ($0.0043, 18 requests, 44 seconds), the links to `docs/`, and `/`, `/demo`, `/privacy`, `/add` on the live site (all 200).

The checks of today, 2026-12-09, on this computer: `npm run verify` passed (28 test files, 443 tests); `npm run e2e` passed 142 of 142; the click sweep found 921 controls, pressed 793, 0 clicks with no result, 0 targets under 40 px. The README says so, with the date.

## Checks
- `npm run verify`: exit 0, 28 files, 443 tests passed, 0 skipped (tsc, lint 0 warnings, build, bundle scan of 91 files).
- `npm run e2e`: exit 0 on the second full run: 142 passed, 0 skipped (7.7 minutes). **The first full run exited 1: 141 passed and 1 failed**, `e2e/inplace.e2e.ts:49` ("a click on any theme shows that theme where the visitor is looking, without scrolling"), on a computer: "Receipt capture speed problems: the page moved", expected scroll 464, got 810 (the page's lowest point). Repeats of that test alone failed 7 of 35 times. See "The intermittent failure".
- `npm run pictures`: 6 passed (20 s); not part of verify.

## The intermittent failure (not caused by this round, not solved)
PQ-17 changed no page code, so this is older, from PQ-15's test and page; it passed in PQ-15's and PQ-16's full runs.
- **What happens:** on a computer, after pressing a theme's row, the page scrolls to its lowest point (810 px) about 290 ms later, where it should stay. Seen on "Receipt capture speed problems" (the last row, page at 464) and, in a debug run, on "Bank feed reliability issues" (73 to 465). The focus is on the panel heading ("panel-said") afterwards. Rate: 7 failures in 35 repeats of that one test, 1 in the first full run; 0 in the second full run.
- **What I tried (2 attempts, both undone):** (1) `focus({ preventScroll: true })` on the heading: the page still moved (3 of 16), so the focus is not the cause. (2) The test waiting until the row stands still before it reads the scroll position (the trace showed Playwright's click retrying "element is not stable"): still failed (2 of 10). Both changes were removed; the files are as committed in PQ-15 and PQ-16.
- **What I could not do:** find the cause. Every instrumented run (a scroll listener, wrapped `focus` and `scrollIntoView`, a mutation observer; about 100 passes) did not fail, so the cause depends on timing. It may be the browser's scroll to the focused heading while the sticky panel is replaced (`key={selected.key}`), Next.js's history handling of `pushState`, or Playwright's own click-scroll; I have not shown which.
- **Why it matters:** if it is the page, a visitor can see the page jump on a click, which is what the owner's rule forbids. If it is the test, the test is flaky. For the reviewer to decide (a fix round: the same test with a scroll-event log that names its caller).
- **The status:** the last full run is green (142 of 142), the first was red once. I report both, and call the round DONE because no PQ-17 change touches this; say if you would rather treat it as STOPPED.
- **The README** says so under "Known limits".

## Break checks (D), each seen red, then restored with `git checkout`
1. A README link pointed at `docs/PRD-GONE.md`: `tests/readme.test.ts` failed "line 153: docs/PRD-GONE.md".
2. A picture with no alt text: the test failed "line 35: a picture with no alt text".
3. The size bar was seen red on the old `home.png` (483,966 bytes against 307,200) before the pictures were retaken.

## Screenshots
`docs/pictures/` (committed, invented data only, DRAFT alt text): `demo-theme-light.jpg` 126 KB, `demo-theme-dark.jpg` 121 KB, `demo-findings-light.jpg` 116 KB, `quote-in-call-light.jpg` 98 KB, `phone-theme-light.jpg` 46 KB, `phone-theme-dark.jpg` 44 KB, `home-desktop.jpg` 88 KB, `home-phone.jpg` 46 KB. Retake them with `npm run pictures`.

## Checker
- **First run: READY.** 0 items MISSED, 2 PARTLY, no quiet shortcut found. (1) B.4, numbers from today's runs: PARTLY only because the checker did not re-run the 7.7-minute browser tests (it re-ran `npm run verify`: exit 0, 443 tests, matches the README). (2) "Full check exits 0": PARTLY because the first full browser run exited 1 on the intermittent test described above, whose cause is not found; the second run passed 142 of 142. Both are disclosed here, in the README and in the handoff, and neither can be fixed inside this round (no product changes), so I did not try a third fix. One nit, fixed: the phone alt texts and the line "On a phone the same page is one column" were loose for a picture of a full-screen panel with a back button; reworded (above).
- **Second run:** not run: nothing it marked MISSED, and the two PARTLY items are open by design (the intermittent test: for the reviewer). The only change since is the wording of three README phrases, checked by `tests/readme.test.ts` and `npm run verify`.

## Live runs
None. No AI call and no paid call. The one network request was an empty POST to the live site's `/api/live` with no access code (answer: 401, before any AI step), and four GETs of its pages.

## New wording (DRAFT)
The README's new sentences, word for word (it is a public page, not words in the product, so `tests/words.test.ts` does not list them):
- "Pinquote turns customer call transcripts into a roadmap a product manager can defend, with the customer's own words behind every line."
- "**Live site: https://pinquote.vercel.app. Try the demo: https://pinquote.vercel.app/demo.** The demo needs no account or code."
- "**Time to first value.** From the home page, one click on "Try the demo" shows "Bank feed reliability issues came up in 5 of 12 calls" and a customer's quote, 0.15 to 0.25 seconds after the home page has loaded, on a computer. On a phone the answer is one tap away and the first quote two. These are the best and worst of three starts on a local production build, measured on 2026-12-09 by `e2e/firstvalue.e2e.ts`; a person adds time to read."
- "Built with Claude Code as the builder and the owner as product manager; the work is in [docs/rounds/](docs/rounds/) and the choices in [docs/DECISIONS.md](docs/DECISIONS.md)."
- "Everything opens in place: choose a theme and its quotes appear beside it, and "See all" opens every finding of the theme in a panel."
- "On a phone the page is one column, and a theme's quotes fill the screen with a button back to the themes; light and dark colours both work." (changed after the checker: it said "the same page is one column", loose for the picture)
- "Day 0 ... The figures below are from the third run, 2026-12-08 ([docs/day0/DAY0-RESULTS.md](docs/day0/DAY0-RESULTS.md))."
- "It is on at https://pinquote.vercel.app (checked 2026-12-09: a request with no code is refused, so it is on), behind an access code that the owner gives out; this page names no way to ask for one."
- "npm run pictures       # retakes the pictures in docs/pictures/ from a local build"
- Known limits: "The ranking can differ from a person's: on the invented calls the model's top three themes were not the key's, because it rated two of the price-rise findings "major" where the key says "blocker", so that theme came fourth, not second ([why](docs/day0/RANKING-GAP.md))." / "The kind and severity of a finding are the model's judgement; on the invented calls they matched the key in 26 of 31 and 24 of 26 cases (live check, 2026-12-09)." / "A quote that is really in the call can still not support the sentence it sits under; code cannot tell, so each quote is shown for you to judge." / "Code removes email addresses and phone numbers, not names; read the lines before you send them." / "Live mode's daily limit on runs is kept in the server's memory, so a restart resets it; the credit limit on the OpenRouter key is the real ceiling." / "Results are kept in one browser: another browser or device does not have them." / "Every figure above comes from invented calls, one model and two routes. It does not show how the product does on your calls."
- "Checks run on 2026-12-09, on this computer: ..." (the README's line under "Run it", with the counts above) and the Known limits line about the one browser test that failed now and then.
- The alt texts of the eight pictures (in the README, one per picture).
- The private case study draft is DRAFT throughout and lives in `private/`.

## Assumptions made
1. **JPEG at quality 80 instead of PNG,** so each picture is under 300 KB. The three PNGs are removed.
2. **A new script,** `e2e/pictures.shot.ts` with its own config (`npm run pictures`), since the repository had none; it uses a local production build with the demo's invented data. It is a `.shot.ts` file so `npm run e2e` does not run it.
3. **The fourth theme in the pictures,** so that the pictures show a theme chosen, not the first one, which is open when the page loads.
4. **"Time to first value" is the PQ-16 measurement,** not a new one; the README says whose numbers they are and how they were taken.
5. **The merge step skipped,** as the guard blocks `git merge` (CLAUDE.md rule 4: the reviewer merges).
6. **Prose by script:** CLAUDE.md rule 13 says to write prose with the file editor. In this round every document was written with the file editor. In PQ-15 and PQ-16 a few lines of prose in the reports and docs went in through short scripts; I name it so the reviewer can judge it.
7. **The README is written for a hiring manager** (the round file's words), so it speaks in plain terms and shows numbers with their dates.

## Questions
- For the reviewer: (1) Is the ranking gap to be settled (`docs/day0/RANKING-GAP.md`)? The README now says openly that the top three differ. (2) PQ-13 to PQ-16 still await merging, in order.
- For the owner, one step at a time: read the block at the top of `private/CASE-STUDY-DRAFT.md`, then the README. Say whether the "Built with Claude Code" line says it as you want, and how a visitor should ask for an access code (the README names none).

## The 4D lines
- **Measured:** AI metrics: none, no AI ran. User metrics: every sentence of the README was read; plainly false 0, out of date 2 (the pictures, the demo description), not checkable 1 (the access code), missing 2 (who it is for with the live link, the limits), undated figures 1 (Day 0): all fixed. Broken links 0; pictures over 300 KB 0 (the old home picture was 484 KB); pictures without alt text 0.
- **Cut, and why:** no new product changes, no prompt changes, no publishing of the case study (the round says so). A picture of the Ask answer and of the brief were not taken: the round asks for the in-place results.
- **Left for Deploy** (feedback, monitoring, improvement): the owner's approval of the README and of the case study draft; a way for a visitor to ask for an access code; the owner's reading of a live "Ask" answer against its quotes; a feedback link.

## Closing lines
- **Out of scope this round:** product changes, prompts, publishing the case study, the unfixed items of PQ-16.
- **One failure that would surprise a junior engineer:** a README can be correct sentence by sentence and still lie by what it shows: the old pictures were of a page that no longer behaved that way, and no test could see it until a test counted picture size and alt text and the pictures were made by a script, not by hand.
- **Predicted against actual:** none predicted.
- **Did we solve the right problem?** Yes for a page that a stranger reads first: it now says what the product does and for whom, links to it, shows today's product and dates every figure; whether the owner likes the way it is put is the owner's to say.
