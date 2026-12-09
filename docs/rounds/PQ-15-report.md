# PQ-15 report: a theme, a menu item or a number card now shows its result in place

**Status:** DONE. No AI call, no package, no `.env*` file read.

## Decide before merging

1. **"See all {n} findings" is below the screen on a computer.** It is at the end of the panel, as the round says. On a 1280×800 screen that is 80 to 222 px below the screen for 6 of the 7 themes; the visitor scrolls to reach it. On a phone it is on the screen for all 7. If it should be seen at once, it can move up under the panel's heading.
2. **The brief preview left the first screen.** Brief is its own view now, so the preview shows there only, and no longer in the first screen or in the home page's picture of it.
3. **"How it works" on the home page says nothing about removing emails and phone numbers.** It is three approved sentences: only the customer's words become findings, an inexact quote is never shown, and the score. The privacy page's heading "Emails and phone numbers are removed first" was left out, because without the words under it ("can miss some") it claims more than the product does. A new sentence can say it, if wanted.

## What changed
- **A theme row** marks itself, puts that theme in the panel beside the list ("What they said about…", "Who raised…"), and moves the focus to the panel's heading. The address becomes `/demo?theme={slug}`; Back and a shared link work.
- **"See all {n} findings"** opens every finding of the theme in a side panel: 480 px on a computer, full screen on a phone. It closes by its button, Escape and Back, and the focus returns.
- **Where the panel would follow the list** a theme opens over the page, with "Back to the themes": full screen up to 480 px wide (a phone), and as a 480 px side panel in a wider window that is still too narrow for two columns (a tablet, a narrow window).
- **The number cards** open what they count: the top theme, the list of calls, the Quotes view, the finding in no theme.
- **Themes, Quotes and Brief** are views with their own address, each starting at the top with the focus on its heading.
- **The home page** has a top bar with "How it works" and "GitHub".
- **Results of one's own calls** use the same page, so they behave the same. Their address holds a theme's number (`?theme=1`), never words from a call.

## Parts
| Part | Done | Files changed | Note |
|---|---|---|---|
| A. Record | yes | `docs/DECISIONS.md`, with `docs/rounds/PQ-15.md` and `docs/rounds/NEXT.md` (the reviewer's) | |
| B. The list drives the panel | yes | `src/app/demo/` (`Demo.tsx`, `Overview.tsx`, new `Drawer.tsx`, new `address.ts`), `src/demo/view.ts`, `src/app/add/Add.tsx` | The side panel is the browser's own dialog; no package. |
| C. One view at a time | yes | the same | The brief's download is unchanged. |
| D. Home page | yes | `src/app/Site.tsx` | |
| E. Checks | yes | `e2e/inplace.e2e.ts` (new), older tests in `e2e/` and `tests/`, `tests/fixtures/approved-words.json`, `docs/WORDS-TO-APPROVE.md` | Older tests that described the jump now describe the panel. |
| F. Report and handoff | yes | this file, `docs/HANDOFF.md` | |

`src/app/wording.ts` holds the new words.

**Break checks, each seen red on computer and phone, then restored:**
1. A theme click that scrolls down again: "the page moved".
2. The panel left on the first theme: the clicked theme's heading is not found.
3. A quote with two words added: "not in Lukas's call".
4. After the first check, a 200 ms slide on the side panel: the motion check failed in all four runs.

## Checks
- `npm run verify`: exit 0, 432 tests passed, 0 skipped.
- `npm run e2e`: exit 0, 90 passed.
- GitHub: left to the reviewer.

## Screenshots
`screenshots/pq-15/` (not committed): `theme-1`, `theme-4` and `findings`, each for computer and phone, light and dark.

## Checker
- First run: **NOT READY**. Two items PARTLY: the calls list and the "In no theme" panel were never scanned for contrast or motion, and motion was counted after waiting for it to end; and "What changed" said a narrow window opens a theme full screen, when it opens a 480 px panel. It also noted that the home page's privacy heading read as a stronger claim there. All fixed.
- Second run: **READY**. Nothing open.

## Live runs
None.

## New wording (DRAFT)
Rows 22 to 26 of `docs/WORDS-TO-APPROVE.md`:
- "See 1 finding"
- "See all {n} findings"
- "Back to the themes"
- "How it works"
- "GitHub"

The approved button "All {n}" is gone, so it left the approved list.

## Assumptions made
- **One finding** reads "See 1 finding", not "See all 1 findings".
- **A theme's address on one's own results is its number,** because the privacy page promises that nothing of a call reaches a log.
- **"Who raised" moved into the panel,** under the quotes, so one click changes both. Its ring is a little smaller there (96 px, was 110 px).
- **"Ask your customers" stays under the list** in the Themes view; an answer is kept while another view is shown. The feedback card shows under Themes and Quotes.
- **"All themes", praise and the finding in no theme** are in the Quotes view.
- **Back does not restore an old scroll position** in the demo: what is shown changes in place.
- **`git pull --ff-only` and `git merge --no-edit origin/main`** from "Before you start": the merge is blocked by the project's guard. `origin/main` was at `55a0682`, already held by `pq-14-approved`, so it would have changed nothing.

## Noticed, not fixed
- A view opened straight from a link shows the focus outline around its heading, because the focus is there.
- `docs/rounds/PQ-16.md`, `PQ-17.md` and `docs/qa-kit/` are the reviewer's, in the working folder; their rounds commit them.

## Commands skipped
- `git merge --no-edit origin/main`, blocked by the guard, with nothing to merge.

## Questions
- For the reviewer:
  1. Is "See all" at the end of the panel still right, given point 1 above?
- For the owner, one step at a time:
  1. Open the demo on your computer, click three themes, then "See all", then Back.
  2. Do the same on your phone.

## The 4D lines
- **Measured:** AI metrics: none, no AI ran. User metrics: none from real visitors. From a theme to its findings, in the browser tests' two screen sizes:

  | | Before | After |
  |---|---|---|
  | Theme to its quotes, computer | 1 click, page jumped 1,611 to 2,005 px; the panel stayed on the first theme | 1 click, 0 px |
  | Theme to its quotes, phone | 1 click, page jumped 2,629 to 2,738 px | 1 tap, 0 px |
  | Theme to all its findings | 1 click and the jump | 2 clicks, page moves 0 px; on a computer "See all" may need up to 222 px of scrolling first |

- **Cut, and why:** nothing the round asked for.
- **Left for Deploy** (feedback, monitoring, improvement): the owner's look on a phone and a computer.

## Closing lines
- **Out of scope this round:** live mode's calls, the prompts and their hashes, the scoring, the brief's content.
- **One failure that would surprise a junior engineer:** the chosen row's small line of text was 2 px taller than the others, so choosing a theme nudged the whole page by 2 px. Only the test that compares the scroll position before and after saw it.
- **Predicted against actual** (when the round file predicted a number): the reviewer saw a jump of about 1,600 px; measured 1,611 to 2,005 px on a computer.
- **Did we solve the right problem?** Yes for the theme click and the menu; whether a visitor now finds all findings without help is for the owner's look.
