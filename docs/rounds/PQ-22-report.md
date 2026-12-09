# PQ-22 report: what the reviewer found walking the live site, five fixed and one asked

**Status:** DONE

Decide before merging:
1. **Two new words are DRAFT** (rows 31 and 32 of `docs/WORDS-TO-APPROVE.md`): "blockers" (finding 6) and "Back to your results" (finding 1). Everything else reuses approved words.
2. **Finding 5 is a question for the owner, and nothing was changed** (below).
3. **Finding 1 has a choice in it** (below): "Add calls" over kept results opens the form with the kept calls and one empty call. It does not add to the results without a new run, because the themes are made by reading all the calls together: pressing "Find the themes" again is one paid run of every call.
4. This branch is built on `pq-21-live-check` (PQ-21 is not merged yet), so it carries PQ-21's commits too. GitHub: left to the reviewer.

## Parts (one for each finding)
| # | Finding | Done | Files changed |
|---|---|---|---|
| 1 | "Add calls" loses its place | yes | `Overview.tsx`, `Demo.tsx`, `Add.tsx`, `live/model.ts`, `wording.ts` |
| 2 | The brief shows raw Markdown | yes | `Overview.tsx` |
| 3 | The home picture has dead items | yes | `Site.tsx` |
| 4 | "Score 13" and "Score 6.75" are not explained | yes | `Overview.tsx`, `demo/brief.ts` |
| 5 | "1 finding, In no theme" is a headline number | asked, nothing changed | none |
| 6 | "3 blocker · 2 major · 0 minor" reads as a typo | yes | `demo/brief.ts`, `wording.ts` |

Tests: `tests/review.test.ts` (new, 7 tests), `e2e/review.e2e.ts` (new, 3 tests on each size), `e2e/live.e2e.ts` (the line that said "Add calls is not there" now walks it), `e2e/demo.e2e.ts` and `tests/demo.test.ts` (the old severity text).

## The findings: before, after, test
**1. "Add calls" loses its place.**
- *Before:* over kept results the menu left "Add calls" out (the code hid it for live results), so a visitor had no way to add a call, and nothing said that was so.
- *After:* the menu lists the same items on every page that has one: Themes, Quotes, Brief, Add calls, Privacy. Over kept results "Add calls" opens the form (`/add?add=1`) with the kept calls as text, one turn to a line, with their names, plans and countries, and one empty call to fill (none when there are already 12). "Back to your results" (row 32) leaves it, and Back does too. A new run replaces the results and returns to them.
- *Test:* `e2e/live.e2e.ts` (both sizes, light and dark): the item is in the menu over results; it opens the form with call 1 and 2 as typed, an empty call 3 and the send button disabled; "Back to your results" returns to the results. `tests/review.test.ts`: the kept calls come back as the same lines through the form's own gate.
- *What I took to be the finding's meaning:* it says "Themes looks selected" on `/add`. Over results the main pane **is** the Themes view, so "Themes" stays marked there: that is true, not a fault. The fault was the missing item. The form itself (a page of one column) and the privacy page have no menu at all, as before; the finding speaks of the page with results, so I left those.
- *Cost the owner should know:* a second run sends all calls again (the access code and one paid call, as the first).

**2. The brief shows raw Markdown.**
- *Before:* the Brief view showed the first theme as text in a code font, with `### 1. …` and `> "…"`.
- *After:* the whole brief (all three themes) is formatted: a heading, the note, the filters line, a heading for each theme with its facts, each quote as a quote with its customer and lines, and the score line. The file that "Download the brief" saves is unchanged Markdown (a test compares it with `brief()`).
- *Test:* `tests/review.test.ts` (headings and quotes are there, no `###`, no `> `, no code font, and every non-empty line of the file is in the page, whole); `e2e/review.e2e.ts` (in the browser, and the downloaded file is the Markdown). The reader handles only what `brief()` writes, and says so in a `shortcut:` comment.

**3. The picture of the app on the home page has dead items.**
- *Before:* its sidebar, chips, cards and buttons looked like controls and did nothing.
- *After:* the whole picture is one link to the demo (the pointer shows it; its parts stay inert, out of the keyboard's way and hidden from screen readers, since the real link, "Try the demo", is at the headline). I chose a link for the whole picture over a link for each sidebar item: every item then does something, and nothing needs a second set of controls.
- *Test:* `tests/review.test.ts` (the link is there, hidden from a screen reader, out of the tab order, and the picture is still inert); `e2e/review.e2e.ts` (a click in the middle of the picture opens the demo, on both sizes).

**4. "Score 13" and "Score 6.75" are not explained.**
- *Before:* the formula was already on the demo, but at the bottom of the theme card, under all seven themes and out of sight of the three scores a visitor reads first (a scroll away on a phone). The scores showed two decimals at most: 13, 8, 6.75.
- *After:* the formula stands directly under the top three rows. Scores are whole or have one decimal: 13, 8, 6.8, 6, 3. The ranking and the bars still use the exact score (6.75), so an order never changes, and two scores can read alike (such as 6.8 and 6.8) with the order set by the exact ones. The brief file uses the same text.
- *Test:* `tests/review.test.ts` (13 → "13", 6.75 → "6.8", 2.25 → "2.3", and every score on the page matches `^\d+(\.\d)?$`); `e2e/review.e2e.ts` (formula above "More themes", all 7 scores whole or one decimal).

**5. "1 finding, In no theme" is a headline number.** Nothing changed. The question for the owner, with a proposal:
- *What it does now:* the fourth card counts the checked findings the grouping left out of every theme (1 in the demo), and it opens them. It is an honest number and it keeps a leftover finding from being lost, but as a headline it makes the product look as if it had a loose end. Over the owner's own calls it is the one place where "the AI missed grouping this" shows.
- *Proposals from what exists* (all computed by code from the demo's data, no new count): **"3 plans compared"** (Free, Pro, Business, which the filter already lets a visitor compare), **"12 countries"** (the number of countries among the 12 customers) or **"7 themes"** (the problems found). My choice would be "3 plans compared", because it points at the filter, which is the feature a recruiter has not yet used.
- *Whichever is chosen,* I would keep the loose findings reachable: as a small link under the list of themes ("1 finding is in no theme"), shown only when there is one, and keep the card in live mode, where it matters most. That is a new sentence, so it is not drafted here.

**6. "3 blocker · 2 major · 0 minor" reads as a typo.**
- *Before:* `3 blocker · 2 major · 0 minor`.
- *After:* `3 blockers, 2 major, 0 minor` (and `1 blocker`, and `, 1 not rated` when there is one). "blockers" is the one new word (row 31); the commas are code. Facts about a theme stay joined by " · " (`5 customers · 5 findings · 3 blockers, 2 major, 0 minor · Score 13`).
- *Test:* `tests/review.test.ts` (the three cases); `tests/demo.test.ts` and `e2e/demo.e2e.ts` hold the new line.

## Checks
- `npm run verify`: exit 0 (tsc, lint 0 warnings, 32 test files, 460 tests, 0 skipped, build, bundle 99 files).
- `npm run e2e`: exit 0, 152 passed, 0 skipped (7.8 minutes; the sweep still finds 0 dead clicks and 0 targets under 40 px, and now meets the picture's link).
- **Break check, run:** with `src/` put back to its state at the end of PQ-21 (`git checkout cc040dc -- src`), `tests/review.test.ts` failed 7 of 7; with this round's `src/` restored, 7 of 7 pass. Finding 1's browser test fails on the old code too (there is no "Add calls" link over results to press); its old line asserted that it was absent.

## Screenshots
`private/pq-22/` (not committed): the brief and the demo on both sizes, from this machine's production build.

## Checker
- **First run: NOT READY**: HANDOFF not updated (MISSED); finding 1 PARTLY (no current-page mark on `/add`, no menu on the one-column pages); the break check had not been run; two weak assertions (a `toBeTruthy` that could not fail, and a test of only the first 12 lines of the brief, which the report called "every line"). It re-ran `npm run verify` (exit 0) and `npm run e2e` (152 passed).
- **Fixes:** HANDOFF updated; the break check run (7 of 7 new unit tests fail on PQ-21's `src/`, 7 of 7 pass now); the two assertions made real (the whole brief is compared) and a stray comment removed.
- **Second run: NOT READY in its own words, READY in substance**, 2 items PARTLY, no quiet shortcut:
  1. Finding 1: "Add calls" is not marked current on `/add`, and the form and privacy pages have no menu. This is the choice stated above and in the questions for the reviewer; I did not build it, because it needs a decision (what is "current" when a page holds the results, and whether the one-column pages should grow a menu).
  2. **One browser test failed once in the checker's full run and passed when run alone:** `[phone] e2e/inplace.e2e.ts:79`, "the address names the theme". It is the intermittent test recorded since PQ-17 (HANDOFF); this round did not touch that file, and my own full run passed (152). So "e2e exit 0" is true of my run and not guaranteed on every run.

## Live runs
None. No AI call, no paid call, no network apart from git.

## New wording (DRAFT)
- Row 31: **blockers** (the plural, in "3 blockers, 2 major, 0 minor").
- Row 32: **Back to your results** (the link that leaves the form that adds calls over kept results).

## Assumptions made
- Finding 1: "Add calls" over results opens the form with the kept calls plus an empty one (up to 12), since the themes need every call read together; and a form with an empty call cannot be sent until that call is filled or removed, as with any form here.
- Finding 3: the whole picture is the link, rather than each of its sidebar items.
- Finding 4: one decimal, rounded half up (6.75 shows as 6.8).
- Finding 5: no change.

## Questions
- For the reviewer: finding 1's reading of "Themes looks selected" (above), and the fact that the one-column pages (the form and the privacy page) have no menu.
- For the owner, one step at a time: **finding 5**: keep the fourth card, or replace it with "3 plans compared", "12 countries" or "7 themes"? Then say whether rows 31 and 32 read right.

## The 4D lines
- **Measured:** AI metrics: none. User metrics: clicks to add another call over results: 1 (was: none possible); score texts that are not whole or one decimal: 0 of 7 (was 1); lines of raw Markdown shown in the brief: 0 (was every line).
- **Cut, and why:** a link for each sidebar item of the home picture (a second set of controls for a picture); adding calls without a new run (the themes need all calls read together); finding 5 (the owner's to decide).
- **Left for Deploy:** feedback: whether a visitor presses the home picture (the owner can see it in the browser's tools, there is no counter); monitoring: `npm run smoke:live` after the merge, which now covers the new pages; improvement: finding 5.

## Closing lines
- **Out of scope this round:** a menu on the one-column pages, the 1 s fade of PQ-21's finding 4, the empty "0 customers" card with one country chosen, `/favicon.ico`.
- **One failure that would surprise a junior engineer:** in this site `Next`'s own link changes the address without telling our code, so a menu item that only changes `?add=1` through it would have done nothing; the item uses the site's own address helper, as the other views do.
- **Did we solve the right problem?** Yes for the five that are about a visitor's first look: each was a thing that looked like a control or a typo; the one that is about what the product's headline says (5) stays for the owner.
