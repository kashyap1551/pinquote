# PQ-26 report: the launch-day check of the live site found nothing broken

**Status:** DONE

Written for: the reviewer, before the 13:00 launch.

**Nothing is broken, so nothing was fixed.** No code, test or word changed. This branch adds only this report, the round file and four screenshots. GitHub: left to the reviewer.

## Parts
| Part | Done | Files changed | Note |
|---|---|---|---|
| 1. The live site, read only | yes | none | counts below |
| 2. Live against `main` | yes | none | live words match a build of `main` (`59b0a6f`) |
| 3. Fix what is broken | nothing to fix | none | |
| 4. Screenshots | yes | `docs/pictures/pq-26/` | 4 pictures |
| 5. This report | yes | `docs/rounds/PQ-26-report.md` | |

## What was checked (10 Dec, about 04:00 CET)
At 1280×800 and 390×844, light and dark.

| Check | Count | Result |
|---|---|---|
| Pages (17 addresses × 4) | 68 visits | all 200 (the not-found page 404, as it should); 0 console errors; 0 failed requests |
| axe, serious or critical | 68 visits | 0 |
| Off the screen, sideways scroll, overlapping text | 68 visits | 0 faults. The one hit is the home page's large quotation mark, whose box overlaps its quote's box; on screen it sits above the words |
| Links: the site's and the README's on GitHub | 28 | all open. GitHub answered four with 429 (too many requests) on the first pass; each gave 200 when asked again slowly |
| Controls clicked (23 page states × 4) | 1,512 clicks | 0 did nothing; 0 smaller than 40×40 px |
| Buttons that appear only after another action: "Remove call 2", "Export the feedback", "Remove the mark", "Delete the feedback" (4 buttons × 4) | 16 presses | all work |
| Light, Dark, System buttons (4 pages × 4) | 16 | all change the colours. The home page has none: it is always dark |
| File upload and consent box on `/add` | 4 each | both work |
| `npm run smoke:live` | 158 checks | 158 passed, **SHIP** |

The click sweep is the repository's own (`e2e/sweep.e2e.ts`) pointed at the live site, with both `/api` routes answered inside the browser, so no AI was called. It leaves out buttons already chosen, the colour buttons (checked apart) and the link to GitHub (checked with the links). **Not pressed on the live site:** what needs an access code or a run made with one: "Find the themes" and "Ask" with a form filled in, "Back to your results", and the follow-up question under an answer. The local browser tests cover these with a made-up service, and pass.

**Deployed:** the words on 13 pages, at the smoke run's two sizes (1440×900 and 390×844), are the same live as in a build of `main`. The last merged round, PQ-25, changed nothing a visitor sees, so it cannot be seen from outside. The last visible changes, PQ-22's, are live: the score formula under the top three, and "3 blockers, 2 major, 0 minor".

## Listed, not fixed
1. **The case study's speed figure does not match today.** `private/CASE-STUDY-SITE.md` says the first quote shows "within 0.45 to 0.61 seconds on the live site". This run measured 1.31 to 2.29 s on the computer size and 1.09 to 2.43 s on the phone size, from this computer. **Settle this before the case study is published:** measure again, or drop the figure.
2. **Phone, "Ask your customers":** the third example question wraps to two lines inside a round button and sits about 3 px from its edge. It stays inside, but looks tight. Changing it is a design change.
3. **Phone, home page:** the picture of the app is cut off at the right by its own frame. The page does not scroll sideways, and the whole picture is a link to the demo. Changing it is a design change.
4. **No case study link** on the site or in the README, so there was none to open. Adding one needs new words.
5. The intermittent page jump on a theme click (PQ-17): 0 of 14 theme clicks moved the page in this run. Its cause is still unknown.

## Screenshots
In `docs/pictures/pq-26/`, committed as the round asks, taken from the live site in light mode: `home-computer.jpg`, `home-phone.jpg`, `demo-computer.jpg`, `demo-phone.jpg`.

## Checks
- `npm run verify`: exit 0; tsc OK, lint 0 errors 0 warnings, 33 files 477 tests passed, build OK, bundle OK.
- `npm run e2e`: exit 0; 152 passed.

## Checker
- **First run: NOT READY**, 1 PARTLY: four buttons that appear only after another action were not in the sweep and the report did not say so. It pressed them itself and found no fault. Everything else DONE, every CLAUDE.md rule KEPT, no quiet shortcut.
- Fixed: I pressed the four on the live site at both sizes, light and dark (the table above), and the "Not pressed" list now names what is left.
- **Second run: READY.** One note, not blocking: "Ask a new question", shown after a follow-up, also needs an access code and was not pressed on the live site; the local browser test only checks that it is there.

## Live runs
None. No AI call, no paid call, no access code typed, no `.env*` read.

## New wording (DRAFT)
None.

## Assumptions made
- "The main screen" is the demo at `/demo`.
- "The case study" link: none exists on the site or in the README; I did not look at the owner's own site.
- The throwaway check scripts stay in `private/pq-26/` (git ignores it) with their logs.

## Questions
- For the reviewer: none.
- For the owner: before publishing the case study, should the speed figure be measured again or taken out?

## The 4D lines
- **Measured:** AI metrics: none (no AI run). User metrics: none. Site: the first quote 1.1 to 2.4 s after leaving the home page, in a script.
- **Cut, and why:** no fixes, because nothing was broken; the two tight spots on the phone would need design changes, which the round rules out.
- **Left for Deploy** (feedback, monitoring, improvement): run `npm run smoke:live` after any deploy; the four items listed above.

## Closing lines
- **Out of scope this round:** new features, new words, redesign.
- **One failure that would surprise a junior engineer:** four README links "failed" with 429. That was GitHub limiting a fast checker, not dead links.
- **Predicted against actual:** none predicted.
- **Did we solve the right problem?** Yes: a visitor at launch meets no dead link, error or dead button that this check could find.
