# PQ-40 report: a PM's walk through the demo

**Update, 15 December:** the reviewer (an AI, not the owner) approved rows 1 to 8 as written. They are no longer DRAFT: their words are in `tests/fixtures/approved-words.json` and the table in `docs/WORDS-TO-APPROVE.md` is empty. The owner has not seen them. The report below is as it was written, when they were DRAFT.

**Status:** DONE. Branch `pq-40-walk` from `pq-39-forward`, pushed after every step. Nothing merged, no pull request opened. No paid call; the access code was never typed or seen. `pq-39-forward` is itself not merged yet, so this branch carries PQ-39's commits too.

## 1. The walk

Walked as a first-time product manager: the home page, the demo (Themes, Quotes, Brief, Revenue, Spec, a theme's findings, a call, "This is wrong"), "Add your calls", the privacy page and the missing-address page. On a computer (1280 by 800) and a phone (390 by 844), light and dark: **116 pictures** from `e2e/walk.shot.ts` (kept out of git in `screenshots/pq-40/`; run `npx playwright test -c playwright.pictures.config.ts e2e/walk.shot.ts`). Every screen was judged against Nielsen's 10 heuristics.

**The list is in `docs/rounds/PQ-40-issues.md`: 21 issues**, each with where, what, heuristic, severity and a picture (selected pictures, 800 px wide, in `docs/walk/pq-40/`; the rest are those 116 files on the owner's disk). Counts by severity: 1 high, 7 medium, 2 low to medium, 11 low.

## 2. The five fixed

Chosen by severity, then by "needs no new feature, no new layout, only DRAFT words". Each has one test, light and dark, on both sizes, and the test was red before the change where I could show it.

| # | Issue | Heuristic | Severity | Fix | New DRAFT row |
|---|---|---|---|---|---|
| 1 | Ask's example answers ignore the filter and did not say so; a quote from a customer the page was not counting | 1 | High | A line under the examples when a filter is on: "These answers were written from all N calls, not only the M calls you filtered to." | 1 |
| 2 | "Find the themes" greyed out with no reason | 1, 5, 9 | Medium | A line beside it lists what is still needed (calls, the tick, the access code); the button points to it with `aria-describedby` | 2 to 5 |
| 3 | Spec chips offered 7 themes, only 3 have a draft in the demo | 5 | Medium | The 4 others say "no draft in the demo" | 6 |
| 4 | Revenue "Effort" boxes: no hint above the list, and not lined up | 6, 10, 4 | Medium | One line above the list says what goes in them; from a tablet width up the boxes stand in one column | 7 |
| 5 | The Brief is tagged "Markdown" and downloads a `.md` file, unexplained | 2, 10 | Medium | A line under the heading: "The download is a plain text file that ends in .md. Any text editor opens it." | 8 |

Tests: `e2e/walkfixes.e2e.ts` (one per fix, light and dark; each also runs the accessibility check); `tests/words.test.ts` has the sample for fix 1's function sentence. Fix 4's test is a test of alignment (left edges within 1 pixel) and of the promise the line makes (a number in a box brings its RICE score); fix 5's checks the download really is a `.md` file.

**One slip of mine, caught by the test:** for fix 4 I first said the boxes had two widths. They are one width; what differed was their left edge (553 px in two rows, 541 in the rest), because each started where the text before it ended. The test was changed to check what is true, went red, and the layout change made it green. The issue list says so.

## 3. Checks

- `npm run verify`: **exit 0** (lint 0 errors 0 warnings, 45 files, **596 tests passed**, build, bundle scan of 112 files).
- `npm run e2e` on the final state: **exit 0, 290 passed, 2 skipped** (9.9 minutes). The 2 skipped are the PQ-39 phone-only tests, skipped on the desktop size.
- `e2e/walkfixes.e2e.ts` alone: all green on both sizes, light and dark (fix 1: 4 tests; fix 2: 4; fix 3: 4; fix 4: 4; fix 5: 4).
- **A thing to know about the test machine:** three other projects on the owner's computer (`chinmaykashyap-site`, `pipefinch`, `rival-radar`) also use port 3400 for their Playwright servers. Twice a run of mine stopped with "port already used" or a refused connection, and one run showed failures that came from another project's page being served. I did not stop their programs; I waited until no other Playwright run was active and ran again. The results above are from those clean runs.

## Measured

- **AI metrics:** none: no AI call.
- **User metrics (what the walk measured):** 21 issues across 5 screens' worth of the demo, by heuristic and severity (file above). The heuristics most often broken were 1 (visibility of system status), 5 (error prevention), 6 and 10 (recognition, help). What worked, for the record, is in the issues file too.
- **After the fixes:** each of the 5 has a test that fails without it. I did not retake "after" pictures of the five fixes.

## Cut, and why

- Issues 6 to 21 are listed, not fixed: most need a layout (a side menu on Add calls and Privacy), a summary written for the privacy page, filters beyond Themes, or a design choice (the spec repeats a quote; the home page's one way on). The round said to leave the rest listed.
- "After" pictures of the five fixes (the tests check the same things; the pictures would be for the reader).
- The round-checker was not run.

## Left for Deploy

- **Feedback:** the owner reads the five fixes on the live page after a merge; the eight DRAFT sentences below need his answer. Issues 6 to 21 are his to rank for the next round.
- **Monitoring:** no counters exist. A PM stuck at "Find the themes" or at the Brief would only show in the feedback link.
- **Improvement:** the walk was by one AI as a PM, on pictures and clicks; it cannot know what a real PM misreads. A real first-time PM watching the same screens would find issues this list does not (it says what the walk did not cover).

## Checker, live runs, new wording

Checker: not run. Live AI runs: none. **New wording on the site, all DRAFT, rows 1 to 8 of `docs/WORDS-TO-APPROVE.md` (PQ-40):**

1. "These answers were written from all N calls, not only the M calls you filtered to." (Ask, under the examples, with a filter on)
2. "Still needed before you can send:" (Add calls)
3. "a customer name and a transcript for each call"
4. "the tick in the box above"
5. "the access code"
6. "no draft in the demo" (Spec, beside a theme with no prepared draft)
7. "Type an effort number for each theme, in days, weeks or points, the same unit for every theme, and its RICE score appears beside it." (Revenue)
8. "The download is a plain text file that ends in .md. Any text editor opens it." (Brief)

The intro of that file now says these rows are waiting. The tag "Markdown" itself was left as it was.

## Closing lines

- **Out of scope this round:** merging, issues 6 to 21, the owner's live check (`npm run eval -- --site`, steps in `docs/HANDOFF.md`), merging `pq-39-forward`.
- **One failure that would surprise a junior engineer:** I measured a width, found a difference in the left edges, and called it "two widths". The numbers (553 and 541) were right; my reading of them was wrong, and only a test written to fail on the real cause showed it.
- **Did we solve the right problem?** The five are the ones that most often make a first-time PM stop or draw a wrong conclusion and could be fixed without a new feature. Whether they were the five a real PM would rank first is not known.
