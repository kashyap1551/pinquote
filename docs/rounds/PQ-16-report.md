# PQ-16 report: the QA kit: no dead clicks, no silent failures, and the last polish

**Status:** DONE, except one step the rules do not let me do (the copy into `.claude/`, below). No AI call, no paid call, no package, no `.env*` file read.

## Decide before merging

1. **The copy into `.claude/` was not made.** CLAUDE.md rule 12 says never edit `.claude/skills/` or `.claude/agents/`, and the guard enforces it, so I skipped part B.2 as the round allows. The three files in `docs/qa-kit/` are committed and are enough to follow. To install them: copy `click-path-audit.md` and `ui-polish-check.md` to `.claude/skills/{name}/SKILL.md`, and `silent-failure-hunter.md` to `.claude/agents/`.
2. **The browser tests now take longer, and CI's limit went from 15 to 30 minutes** (`.github/workflows/ci.yml`, the e2e job). The sweep alone is about 4.5 minutes on this computer; the whole run was 7.1 minutes here, and CI's machine is slower. Say if you would rather keep 15 and cut the sweep.
3. **Four controls grew to 40 px**, so the look changes a little: the filter chips (28 px), the Light, Dark and System switch (28 px), and the small links such as "Show in the call" (16 to 20 px). In a theme's panel the two links of a quote now wrap together.
4. **Three HIGH findings were fixed, and they show new words** (DRAFT, rows 27 to 29 of `docs/WORDS-TO-APPROVE.md`, below).
5. **"Quotes" now opens its first theme**, so a quote is on the screen at once (CLICK-PATH-1).
6. **"See all {n} findings"** is still below the screen on a computer for 6 of 7 themes (from PQ-15, unchanged).

## What changed
- **A. Records:** three dated lines in `docs/DECISIONS.md`: the kit is adapted from ECC and not installed, why not, and the owner's rule.
- **B. The kit:** `docs/qa-kit/` committed as it was; a "Credits" section in the README naming ECC and its MIT licence (the README is still not approved); a rule in `docs/HANDOFF.md` to follow the click-path audit before a push that touches the interface.
- **C. The sweep:** `e2e/sweep.e2e.ts`, below.
- **D to F:** below.
- **G:** `e2e/firstvalue.e2e.ts`, below.

## Parts
| Part | Done | Files changed | Note |
|---|---|---|---|
| A. Records | yes | `docs/DECISIONS.md` | |
| B. The kit | partly | `docs/qa-kit/*` (the reviewer's, committed), `README.md`, `docs/HANDOFF.md` | B.2 skipped, decide 1 |
| C. The sweep | yes | `e2e/sweep.e2e.ts`, `src/app/globals.css`, `src/app/Shell.tsx`, `src/app/ThemeSwitch.tsx`, `src/app/demo/Overview.tsx`, `tests/words.test.ts` | |
| D. Click-path audit | yes | `src/app/demo/Demo.tsx`, `e2e/inplace.e2e.ts` | CLICK-PATH-1 fixed with a test |
| E. Silent-failure hunt | yes | `src/app/demo/Ask.tsx`, `src/demo/brief.ts`, `src/demo/view.ts`, `src/live/model.ts`, `src/lib/ask/handler.ts`, `src/lib/live/handler.ts`, `src/app/wording.ts`, `tests/ask.test.ts`, `tests/live.test.ts`, `tests/liveModel.test.ts` | three HIGH fixed, each with a test |
| F. Polish | yes | `src/app/globals.css`, `tests/polish.test.ts` | table below |
| G. Time to first value | yes | `e2e/firstvalue.e2e.ts` | |
| H. Break checks | yes | none left in the code | below |
| I. Report, handoff, CI | yes | this file, `docs/HANDOFF.md`, `.github/workflows/ci.yml` | |

## The dead-click sweep (part C)
It opens 25 pages and states, at 1280 by 800 and 390 by 844 (50 runs): home; `/demo` in Themes, each of the 7 ranked themes, Quotes and Brief; the findings panel, the list of calls, the finding in no theme, a call, "This is wrong" (with and without a reason chosen), an answer with a filter on, the open menu; Add calls (empty, ready to send, the results, a question filled in); privacy; and a page that is not there. Each control is clicked from a fresh page, scrolled to the middle of the screen first. A click passes when the address changes, a dialog or panel opens, the focus moves to a new heading or region, or other words come into the screen. Also passing: a download, a new tab, the browser's own question, and the browser's own "choose one" message on a form with something missing. The AI routes are answered in the test by the product's own handlers with a made-up service.

- **Controls found:** 921 (611 on a computer, 310 on a phone). **Clicked:** 793. **Skipped:** 128, each with its reason: 87 are the Light, Dark and System switch (it changes colours, not words, and `look.e2e.ts` and `motion.e2e.ts` check both themes); 24 are "All plans" and "All countries" while already chosen; 15 are the menu link of the view already shown; 2 are the link to GitHub (another site). The reasons are written beside the code as `data-qa-skip`.
- **Dead clicks:** the first run showed **120 clicks with no result**, of 4 kinds: the colour switch (90), the already-chosen "All" chips (26), the current view's link (2), and "Keep this mark" with no reason chosen (2). **None was a control that does nothing by mistake,** so no code was changed for them: 118 are now named skips (the round allows a skip with its reason), and 2 are "Keep this mark" (one at each size) and pass by the browser's own message. The final run's skips are 87 and 24 where the first run's were 90 and 26, because the first run also visited three praise-theme pages that have no address. **Now 0 unexplained.** No control looked clickable without being one.
- **Clicks that passed only by a way beyond the round's four:** 31 of the 793. 21 pressed "Download the brief" (a download, which the round says to skip); 4 pressed "Delete everything" (the browser's own question); 4 pressed "How your calls are handled" (a new tab); 2 pressed "Keep this mark" with no reason (the browser's own "choose one" message). The other 762 passed by one of the four. The sweep prints these as `beyond`.
- **Hit areas:** 29 controls were under 40 by 40 px (the chips and switch at 28 px, the links at 16 to 20 px, the "Pinquote" link at 30 px). **Now 0**, on both sizes. Form fields (text boxes, ticks, radios) are not part of the sweep.
- **Keyboard ring:** every found control draws a focus ring when the keyboard reaches it: 0 without.
- **A fault of the test's own, found on the way:** the first run visited the 3 praise themes as if they had an address of their own; they have none.

## The click-path audit (part D)
From the home page to the first result, through the demo, and the way through Add calls to its results. Findings:

```text
CLICK-PATH-1 [HIGH]
  Touchpoint: "Quotes" in the menu, and the "35 quotes" card, in src/app/demo/Demo.tsx
  Pattern: 4, missing transition (the label promises quotes)
  Trace: 1. press "Quotes". 2. the view opens at its top.
  Expected: a customer's quote on the screen.
  Actual: only closed theme rows ("1. Bank feed reliability issues", and so on); a quote needed another press.
  Fix: the first theme is open (or the one finding-in-no-theme row when there are no themes). FIXED; the views test now asserts a quote in view, seen red without the fix.

CLICK-PATH-2 [MEDIUM]
  Touchpoint: "Themes" in the menu, src/app/demo/Demo.tsx (go)
  Pattern: 1, a reset the action does not own
  Trace: choose theme 4, open Quotes, press "Themes".
  Expected: theme 4 still chosen.  Actual: the first theme. Back brings theme 4 back.
  Fix: keep the last chosen theme when returning. NOT FIXED, listed.

CLICK-PATH-3 [MEDIUM]
  Touchpoint: the three example questions in "Ask your customers", src/app/demo/Ask.tsx
  Pattern: 7, out of view
  Trace: scroll so a chip is at the bottom edge, press it: the answer opens just under it, below the screen.
  Fix: scroll the answer into view, or put the answers above the chips. NOT FIXED, listed. The sweep presses from the middle of the screen, where it is seen.

CLICK-PATH-4 [LOW]
  Touchpoint: the "Pinquote" link on the Add calls page, src/app/Shell.tsx
  Pattern: a click that discards what was typed, with no warning.
  Fix: ask before leaving a filled form. NOT FIXED, listed.

CLICK-PATH-5 [LOW]
  Touchpoint: "See all {n} findings", src/app/demo/Overview.tsx. Carried from PQ-15: 80 to 222 px below the screen on a computer for 6 of 7 themes.
```

## The silent-failure hunt (part E)
Done by reading, following `docs/qa-kit/silent-failure-hunter.md`; no agent was started, since the agent file cannot be installed (decide 1). Files read: `src/app/api/live/route.ts`, `src/app/api/ask/route.ts`, `src/lib/live/handler.ts`, `src/lib/live/pipeline.ts`, `src/lib/ask/handler.ts`, `src/lib/ask/gate.ts`, `src/lib/ai/groq.ts`, `src/lib/ai/openrouter.ts`, `src/lib/ai/schemas.ts`, `src/lib/config.ts`, `src/live/model.ts`, `src/live/ask.ts`, `src/live/store.ts`, `src/feedback/store.ts`, `src/lib/browserStore.ts`, `src/demo/load.ts`, `src/demo/brief.ts`, `src/app/add/Add.tsx`, `src/app/demo/Ask.tsx`, `src/app/demo/Feedback.tsx`, `src/app/error.tsx`, `src/app/saveFile.ts`.

```text
SILENT-1 [HIGH]
  Where: src/app/demo/Ask.tsx, Answered
  What happens: the AI answers, the gate drops every sentence.
  What the visitor saw: "Not in your calls." and, under it, "N sentences were left out" - the calls may well say something.
  Fix: FIXED. When sentences were left out, only that line shows. The server logs "ask outcome=nothing_held dropped=N", counts only. Two tests.

SILENT-2 [HIGH]
  Where: src/app/demo/Overview.tsx and src/demo/brief.ts
  What happens: the grouping step puts no problem in any theme (an empty list, or ids that do not exist).
  What the visitor saw: "No problems or requests in these calls." while the checked problems sat under "In no theme", and the brief said it too.
  Fix: FIXED. The page and the brief say how many were found and are in no theme. The server logs "live outcome=no_theme findings=N dropped=N". Tests for the page, the brief and the log.

SILENT-3 [HIGH]
  Where: the same.
  What happens: the quote check leaves out every finding of a run.
  What the visitor saw: "No problems or requests in these calls."
  Fix: FIXED. "No finding passed the quote check." Same log line. Tests.

SILENT-4 [MEDIUM]
  Where: src/lib/ai/groq.ts (the wait after "too many requests": up to 10 minutes, 8 times, no deadline of its own)
  What happens: a long wait runs past the route's own limit (300 s for a run, 120 s for a question).
  What the visitor sees: after minutes, "The server could not be reached or did not answer properly."
  Fix: stop waiting after about 30 seconds in live mode and say "the AI service did not finish". NOT FIXED, listed.

SILENT-5 [MEDIUM]
  Where: src/lib/live/handler.ts (aiFailed) and src/lib/ai/groq.ts
  What happens: the log line holds the kind only: a bug says "unexpected" with no error name; "could not be reached" does not say time-out or refusal; a refused key does not say 401 or 403.
  What the visitor sees: the right message, but whoever runs the server has little to go on. Kept on purpose, since the service's own words can repeat a call.
  Fix: log the error's name and the status. NOT FIXED, listed.

SILENT-6 [LOW]  src/lib/ask/handler.ts: if every quote talks to an AI, the server answers an empty answer without asking, and the page says "Not in your calls." A contrived case.
SILENT-7 [LOW]  src/app/error.tsx: a page that broke shows its own message and writes nothing itself; the host's log holds it.
```
Count: 3 HIGH (fixed), 2 MEDIUM, 2 LOW. No CRITICAL.

## The polish check (part F)
| Check | File and property | Before | After |
|---|---|---|---|
| Hit areas | `globals.css`, `.ds-chip` `min-height` | 28px | 40px |
| Hit areas | `.theme-switch button` | 28px | `min-height` and `min-width` 40px |
| Hit areas | `.ds-link` | an inline link 16 to 20px | `inline-flex`, `min-height` 40px |
| Hit areas | the "Pinquote" link, `Shell.tsx` and `Overview.tsx` | 30px | `min-h-10` |
| Hit areas | the two links of a quote, `Overview.tsx` | could stack, one over the other | wrap together |
| Numbers that change | `.k-meta` `font-variant-numeric` | not set | `tabular-nums` (the counts of "Counting 12 of 12 calls", findings, mixes) |
| Headings wrap well | `globals.css`, `h1, h2, h3` and `.k-meta` `text-wrap` | not set | `balance`, and `pretty` |
| Press states | chips, links, buttons, menu, switch: `:active` | none | a step in (`scale(0.97)`; links 70% opacity) |
| Hover states | chips, switch, links, a theme row | none | a surface shade, a thicker underline, the row shaded |
| `transition: all` | the whole site | none | none, and `tests/polish.test.ts` now fails on `transition: all`, `transition-property: all`, `will-change: all` and the `transition-all` class |
| Focus ring | every control | already on | checked on all 921 by the sweep |

Looked at and left alone: nested corners (the cards' padding is far from their radius), image edges (the site has no pictures), motion (the reduced-motion tests stand).

## Time to first value (part G)
From the home page, on this computer's production build (the seconds are the page's own; a person adds time to read). Best and worst of three starts:

| | Clicks to the answer ("Bank feed reliability issues came up in 5 of 12 calls") | Seconds | Clicks to the first customer quote | Seconds |
|---|---|---|---|---|
| Computer, 1280 by 800 | 1 ("Open the demo") | 0.15 to 0.25 | 1 | 0.16 to 0.25 |
| Phone, 390 by 844 | 1 | 0.15 to 0.30 | 2 (open the demo, tap the top theme) | 0.21 to 0.35 |

This is the number for the case study's "Measured" line.

## Break checks (part H), each seen red, then restored
1. **A handler that does nothing** (the filter chips): the sweep failed on "Free", "Pro", "Business" and every country: "nothing changed".
2. **A result only below the fold** (the example answers pushed 1,500 px down): "changed only out of view", for all three chips.
3. **`transition: all` on one rule:** `tests/polish.test.ts` failed at `globals.css:241`.
4. **A button of 30 by 30 px** ("Download the brief"): "30x30".

## Checks
- `npm run verify`: exit 0, 440 tests passed, 0 skipped, lint 0 warnings.
- `npm run e2e`: exit 0, 142 passed, 0 skipped, in 7.1 minutes.
- GitHub: left to the reviewer.

## Screenshots
None new: the round asked for none.

## Checker
- First run: **NOT READY**, three items PARTLY and no item MISSED. (1) The sweep passed some clicks by ways beyond the round's four: now counted and printed, 31 of 793 (see the sweep section). (2) 116 of the first run's dead clicks became skips and the rest were widened away: said plainly in the report now, with the reason that none was a mistake. (3) It could not run the browser tests: I ran both checks. It also named the CI limit change (decide 2), already disclosed.
- Second run: **READY**, with one fix: a count in the report (116 and 4) disagreed with its own breakdown; it is 118 and 2, corrected. Nothing else open.

## Live runs
None.

## New wording (DRAFT)
Rows 27 to 29 of `docs/WORDS-TO-APPROVE.md`:
- "1 problem or request was found, but it is in no theme."
- "{n} problems and requests were found, but none is in a theme."
- "No finding passed the quote check."

And the README's new "Credits" section (the README is not approved): "The checks in docs/qa-kit/ are adapted from ECC (MIT licence, © 2026 Affaan Mustafa). ECC itself is not installed."

## Assumptions made
- **"Every view and theme"** means the 7 ranked themes of the demo, each by its address; praise themes have none.
- **A control** is a link, button, summary, tab, or anything that shows a pointer; text fields, ticks and radios are not in the sweep.
- **A fresh page** is a new load with the browser's storage emptied, but for the results page, which gets the results a run would leave.
- **Pressed from the middle of the screen,** so that a result just below a control at the very edge is not counted as lost (CLICK-PATH-3).
- **Colour-only and already-chosen controls are skipped with a reason,** since the round's four ways to pass are about words and places.
- **The browser's own message counts** for a form with something missing, as the browser's own question counts for "Delete everything".
- **The hunt was done by reading,** not by an agent (decide 1).
- **The merge step** of "Before you start" was not run: the guard blocks it. `origin/main` is now at `830ab73`, the merge commit of PR #14, which holds nothing that this branch lacks.
- **`docs/qa-kit/` files** were committed as they were, with no change.

## Noticed, not fixed
- The README's access-code line (from PQ-13) is unchanged.
- The 5 click-path and 4 silent-failure findings listed above that were not fixed.

## Commands skipped
- `git merge --no-edit origin/main`, blocked by the guard, with nothing to merge.
- The copy into `.claude/skills/` and `.claude/agents/`, forbidden to me by CLAUDE.md rule 12.

## Questions
- For the reviewer:
  1. Copy the three kit files into `.claude/`, or leave them in `docs/qa-kit/`?
  2. Keep the 30-minute limit for the browser tests, or cut the sweep?
  3. Should CLICK-PATH-2 and 3 and SILENT-4 and 5 be a round of their own?
- For the owner, one step at a time:
  1. Open the demo on your computer and press "Quotes": is a quote there at once?

## The 4D lines
- **Measured:** AI metrics: none, no AI ran. User metrics: dead clicks 120 before (none a mistake) and 0 now; controls under 40 px: 29 before, 0 now; time to the answer 1 click and under 0.3 s; to the first quote 1 click on a computer, 2 on a phone. Three places where an AI step that went wrong read as "no problems" are fixed.
- **Cut, and why:** SILENT-4 and 5 and CLICK-PATH-2, 3 and 4, which are medium or low, and not asked for.
- **Left for Deploy** (feedback, monitoring, improvement): the owner's look on a phone and a computer, at the bigger chips and links; whether the 30-minute limit holds on CI; the server log lines `ask outcome=nothing_held` and `live outcome=no_theme` are new to watch.

## Closing lines
- **Out of scope this round:** new features, the AI prompts, prices, and ECC's installer, hooks or other skills.
- **One failure that would surprise a junior engineer:** a "restore" with `git checkout` of files that hold the round's real, uncommitted work would have wiped it; the permission check stopped it, and the work was committed before the break checks.
- **Predicted against actual** (when the round file predicted a number): none predicted.
- **Did we solve the right problem?** Yes for clicks that show nothing and for the AI faults that said "no problems"; the owner's rule is held by a test, not by a hope.
