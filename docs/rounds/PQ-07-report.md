# PQ-07 report: each theme's bar shows the score that ranks it; the new direction is cut

**Status:** DONE for parts A and B. Part C is CUT on the reviewer's word, given in chat during the round: the owner wants a different design for each product, and it comes in the next round.

## Decide before merging

1. **The home page's floating "Top theme" card lost its bar.** The bar measured customers. By score the top theme's bar would always be full, beside words that say "5 of 12 customers", so I took the bar away and kept the words. Agreed?
2. **Under "More themes", nothing says what the bar measures.** The label is the customer count, as part B asks, and only the top three show their score beside the bar. With the Pro filter, three themes tie at score 6 and draw three equal full bars for 3, 3 and 2 customers. Should each row also say its score? That needs no new words ("Score 6" is approved).
3. **A second set of mockups arrived during the round** (`pinquote-*-v2.*` and a changed `DEPTH.md`). I committed the app pictures and `DEPTH.md` unchanged in their own commit. Keep them, or remove them in the next round?
4. **The two website mockups are left out of the repository** (`career-copilot-site-v2.*` and `pinquote-site-v2.*`): their footers carry the owner's full name, and the repository is public. The owner chose this before the push. This departs from "commit the folder unchanged". `DEPTH.md` still names the files, and git now ignores them (`.gitignore`).
5. **The branch is `pq-07-bars`, not `pq-07-depth`.** It is the checked work replayed from `main` without those four files and without part C, which had been built and then undone. The first branch was never pushed; it stays on the owner's computer, with part C and its checks (commit `867c770`) if the next design wants them.

## What changed

- A theme's bar is its score as a share of the top score. The customer count stays as its label. The home page's picture of the demo is the same component, so its bars changed too.
- The floating "Top theme" card on the home page has no bar any more (point 1 above).
- `tests/bars.test.ts` draws the demo's first screen for every set of plan chips with every set of country chips (32,768 filters) and reads the bars from the markup: ranking order, longest first, each as long as its score.
- A browser test measures the bars' real lengths on a computer and a phone.
- The records of part A, the change of plan, the owner's choice on the mockups, and the mockups the round file named, less the website one.

## Parts
| Part | Done | Files changed | Note |
|---|---|---|---|
| A. Records | yes, less one mockup | `docs/DECISIONS.md`, `docs/design/new-direction/`, the round file, `.gitignore` | The folder was committed first, unchanged but for the website mockup (`4661f0b`, point 4). Two more lines record the change of plan and the owner's choice. |
| B. The bars | yes | `src/app/demo/Overview.tsx`, `src/app/page.tsx`, `tests/bars.test.ts`, `e2e/look.e2e.ts` | The test was seen red against the old length before the change. |
| C. The new direction | **CUT** | none, against `main` | The reviewer's change of plan: a different design for each product, next round. |
| D. Checks | the parts that apply | `e2e/look.e2e.ts` | Break check 1 and the screenshots. Contrast on glass, reduced motion and break checks 2 and 3 belong to part C and are cut with it. |
| E. Report and handoff | yes | this file, `docs/HANDOFF.md` | |

Of the round's "Done when", two lines no longer apply: the new direction on the home page and the demo, and motion stopping for visitors who ask for less.

## Checks
- `npm run verify`: exit 0, 325 tests passed, 0 skipped. The bar test takes about 14 seconds of it.
- `npm run e2e`: exit 0, 24 passed, 0 skipped.
- **Break check 1** (a bar's length made the customer count again): seen red, then restored. The markup test failed 2 of 2 (it drew 100, 80, 80, 60, 60, 60, 60 where the scores give 100, 62, 62, 52, 46, 23, 23); the browser test failed on computer and phone.

## Screenshots
`screenshots/pq-07/` (not committed): the home page and the demo, the demo also with the Pro filter, on a computer and a phone, in light and dark. They show PQ-06's look with the new bars. They are not compared with the new mockups, because part C is cut.

## Checker
- **First run: NOT READY.** One item PARTLY: B.1, the home card's bar still measured customers. Fixed: the bar is gone. It also found a record quoting words that no record has ("in this look", now "in the new look") and a comment line I had re-indented in `Overview.tsx`; both fixed. It marked CLAUDE.md rule 3 BROKEN until the owner answered on the name.
- **Second run: READY**, with rule 3 still open until the owner's answer. It saw two untracked items that are not this round's (`docs/design/own-look/`, `docs/rounds/PQ-08.md`); neither is committed.
- **After the second run:** the owner answered, and the branch was rebuilt without the four files (point 5), so the rule is met in what is pushed. The code is the code the checker saw.

## Live runs
None. The prompt is unchanged, hash `f875b9d90771`.

## New wording (DRAFT)
None.

## Assumptions made
- "Every filter in the demo" means every combination the chips can make, not only one chip at a time.
- The browser measurement is extra: each row is its own grid, so the markup alone cannot show that equal scores draw equal lengths.
- The home page has no filter, so its screenshots are taken once for each size and setting.
- A comment in `Overview.tsx` still gives live mode the number PQ-07 ("add colours when live calls can bring their own plans"). Named here, not changed.

## Questions
- For the reviewer:
  1. The five under "Decide before merging".
  2. The records give PQ-08 to live mode "in the new look" and PQ-09 to going online. With the new design in the next round, which number is which?
- For the owner, one step at a time: none.

## The 4D lines
- **Measured:** AI metrics: none, since no AI call was made. User metrics: none, since the product is not online and nothing is tracked. Code checks only: 32,768 filters for the bars.
- **Cut, and why:** part C and its checks, on the reviewer's word: the owner wants a different design for each product.
- **Left for Deploy** (feedback, monitoring, improvement): ask a first user what they think a bar's length means (point 2 above). Nothing watches the live site yet, because there is none.

## Closing lines
- **Out of scope this round:** live mode, any AI call, the access code, the privacy page, "Ask your customers", "This is wrong", and now the new design.
- **One failure that would surprise a junior engineer:** a bar's width in percent is a share of its own row's track. Each row is its own grid, so a wider label in one row would shorten that track, and two equal scores would draw two lengths while every percentage in the markup stayed right.
- **Predicted against actual:** the round file predicted no number.
- **Did we solve the right problem?** The bars now agree with the ranking, which was the fault; whether a reader knows that a bar means score is not tested.

## PQ-07b: one track for every row

**Status:** DONE. GitHub's checks passed on `e6f13eb`: both e2e jobs (push and pull request) and both verify jobs, with PQ-07's test unchanged.

### What changed
- Side by side, the third column of a theme row (the customer count) has a fixed width, `7.5em`, in place of `auto`. Every row's bar now gets the same track.
- A long theme name wraps inside its column (`wrap-anywhere`). Before, a long word ran out of it.
- A new browser test; PQ-07's test is unchanged. One dated line in `docs/DECISIONS.md`.
- The home page's picture is drawn live from the same component, so there was no image to remake. Looked at on the screenshot: it is right.

### Which fix, and why
A column whose width does not depend on its text, not one grid with subgrid rows. The rows sit in two lists under two headings ("Top three themes" and "More themes"), so one shared grid would have to pass through each section and list. A fixed column is one class and holds in both. Its cost: a count too wide for `7.5em` goes onto a second line.

### The cause was the customer count, not the theme name
The round file expected a very long theme name to fail on any font. It changes no track: the name's column was already capped at 220 px. The column sized by its words was the count's, and the first row's count is bold. So the test does both: the long name (wraps, stays in its column, tracks unchanged) and a long customer count (the one that moves a track on any font).

### The new test, before and after
| Computer, no filter and Pro | Before | After |
|---|---|---|
| As it is (widest less narrowest track) | fails, 0.72 px | passes |
| One very long theme name | tracks as above; the name runs 465 px out of its column | passes |
| One very long customer count | fails, 60 px | passes |

On the phone the tracks were already equal (the bar has the whole width under the words); before the fix it failed only because the long name ran out of its column.

- **Break check** (the first row given its own `auto` column again): seen red on this Mac, tracks 20 px apart, then restored. The phone passes it, as above.
- `npm run verify`: exit 0, 325 tests passed, 0 skipped.
- `npm run e2e`: exit 0, 26 passed, 0 skipped.

### Leftover edits found at the start
The working tree already held uncommitted changes to `Overview.tsx` and `look.e2e.ts`, made seconds after the round file was written. One added a line to PQ-07's test, which this round keeps unchanged. They are not in this branch: they are kept in a stash on the owner's computer (`git stash list`), and the work was done again test first.

### Checker
One run: **READY**, nothing MISSED or PARTLY. It repeated both checks (325 tests, 26 browser tests) and measured no difference between tracks on `/demo` and `/` at ten widths from 320 to 1920 px, also with Verdana forced. Left for after it: the push and GitHub's checks.

### The 4D lines
- **Measured:** AI metrics: none, no AI call. User metrics: none, the product is not online. Code checks only: the track widths above.
- **Cut, and why:** nothing.
- **Left for Deploy** (feedback, monitoring, improvement): live mode brings theme names the AI writes, so long names need a look there with real lengths.

### Closing lines
- **Out of scope:** the Editorial look (PQ-08), any new words, live mode.
- **One failure that would surprise a junior engineer:** `auto` in one row's grid knows nothing about the next row's grid. The Mac drew the first track 0.72 px narrower all along, and the old test's 1 px limit let it pass until Linux fonts made the gap wider.
- **Did we solve the right problem?** Yes: the layout was wrong, and equal scores now draw equal lengths whatever the font.
