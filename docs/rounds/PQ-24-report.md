# PQ-24 report: an approval sheet for the new words

**Status:** DONE

Written for: the owner, who opens one file, presses buttons for about six minutes and pastes one line to the reviewer.

**Decide before merging:**
1. Nothing a visitor sees changes in this round. The only changes are a script, its browser code, its tests, one line in `package.json` (the script name, no package) and `docs/HANDOFF.md`.
2. **How the owner opens it:** run `npm run approve-sheet`, then open `private/approve.html` in a browser (it is git-ignored, so it is only on this computer).
3. **DRAFT rows on the sheet: 32**, in 7 groups, plus **5 questions** from the top block of `private/CASE-STUDY-SITE.md`. The README is also DRAFT but is not a row; the sheet's first paragraph says to read it where it is.
4. This branch (`pq-24-approve-sheet`) sits on top of PQ-23, which sits on PQ-22 and PQ-21: none of those is merged yet. PQ-24 touches none of their files except `docs/HANDOFF.md`.
5. GitHub: left to the reviewer.

## Parts
| Part | Done | Files changed | Note |
|---|---|---|---|
| The sheet | yes | `scripts/approveSheet.ts`, `package.json` | `npm run approve-sheet` writes `private/approve.html` |
| What the page does | yes | `scripts/approveSheetClient.js` | put into the file as it is; the tests load the same file |
| The questions group | yes | same two files | read from `private/CASE-STUDY-SITE.md` if it exists; left out if not |
| Tests | yes | `tests/approveSheet.test.ts` | 17 tests |
| Handoff | yes | `docs/HANDOFF.md` | the command and when to run it again |

The site's script (`~/Desktop/chinmaykashyap-site/scripts/approve-sheet.ts` and its client) was read, not changed. What I changed from it: this repo's list has no status column (every row is DRAFT; an approved row moves to `tests/fixtures/approved-words.json`), so the sheet reads the list's own headings as its groups, and it needs no build first. The copied line starts `PINQUOTE`.

## What the owner sees
- Each DRAFT row once, with its "where it shows" and the round, the sentence before it and the sentence after it in grey, and Approve and Change (Change opens a box for his own words). Pressing the chosen button again takes the choice back.
- "Approve all N on this page" for each group; it does not overwrite a Change.
- At the end, "Questions", each with a small answer box.
- A sticky bar: "{a} approved, {c} to change, {r} left, {q} questions left", **Copy for the reviewer** and **Start over** (it asks first).
- It copies, for example, `PINQUOTE approved: 1-13. Change: 14 "new words". Q1: no`. A Change with no words stops the copy and says which number needs words.
- Ticks and answers are kept in the browser's local storage. A tick is kept only for a sentence that is still the same (a short hash), so a changed sentence never keeps an old tick, and the sheet says how many were let go.
- Light and dark follow the browser; text and buttons are keyboard-reachable, with a visible focus ring and buttons 44 px tall.

## Checks
- `npm run verify`: exit 0; tsc OK, lint 0 errors 0 warnings, 33 files 477 tests passed, build OK, bundle OK.
- `npm run e2e`: not run, because no page of the site changed.
- By hand, in a real browser (Playwright, a throwaway script, deleted): on a phone-size window, light and dark, "Approve all 13", one Change with words and one answer gave `PINQUOTE approved: 1-13. Change: 14 "new words". Q1: no`; a reload kept the count; Start over cleared it; the page made no request but its own file.
- **Break check, run:** I broke the code seven ways, one at a time, and each made the sheet's tests fail (then restored with `git checkout`): the markup escape switched off (1 test failed), the `PINQUOTE` word changed (4), every number run together (2), the rows cut to one digit (2), the questions left out of the line (1), the stale-tick check removed (1), a stylesheet link added to the page (1). 7 of 7 caught; `git status` shows the two files as committed.

## Screenshots
Two, not committed, in the session's scratch folder (light and dark, the phone-size window at the questions). None in the repository.

## Checker
**Run 1: READY.** 0 MISSED, 1 PARTLY. It ran `npm run verify` (exit 0), the test file and `npm run approve-sheet` (32 rows, 7 groups, 5 questions), and drove the page in its own browser: Approve all, Change with words, Q1, copy, reload, Start over, no request beyond the file. All 13 rules KEPT, no quiet shortcut.
- PARTLY: it did not view light and dark itself; the CSS and a test for it exist, and my two screenshots are not in the repository (they are not committed by design). Nothing to change in code.
- The new-wording list named only some of the sheet's words: fixed above, now every string.
- Its notes, not items: the in-page code (`start`, `paint`, storage) has no automated test, only `copyText`, `restore`, `hash` and `ranges` do, so the page rests on the by-hand run; a failed save after load is not told to the owner; the "every row once" test reads rows with the same pattern as the code (`tests/words.test.ts` guards the list's shape). All listed, none fixed: the round did not ask.
**Run 2:** not needed; the only fix was the report's wording list, and the round allows two runs only for MISSED or PARTLY in the work.

## Live runs
None. No network use, no AI call.

## New wording (DRAFT)
None for a visitor. The sheet's own words are for the owner only and never on the site. All of them, word for word:
- Title and heading: "Approve the words"; "Approve the words of Pinquote".
- First paragraph: "N sentences, about M minutes to read. Each stands among its neighbours, which are in grey. Press Approve, or Change and write your own words. Your ticks stay in this browser, so you can stop and come back. The README is also still a draft: read it where it is."
- Empty: "No sentence is waiting for approval."; without scripts: "This sheet needs JavaScript to tick."
- Buttons and labels: "Approve"; "Change"; "Approve all N on this page"; "Copy for the reviewer"; "Start over"; "Your own words for No. N"; "Your answer to question N"; "The line for the reviewer" (read aloud).
- Under each row: "No. N. {where it shows}. Added in {round}."
- Headings: each group's heading from the list, then "Questions (N)".
- The bar: "{a} approved, {c} to change, {r} left, {q} questions left"; "N left" before the page loads.
- Messages: "Write the new words for No. N first, or press Change again to take it back."; "Copied. Paste it to the reviewer."; "Your browser did not allow copying. The line is selected above: copy it yourself."; "Clear every tick, every new wording and every answer?"; "N earlier ticks were let go, because those sentences have changed since you made them."; "This browser will not remember your ticks. Copy before you close the page."

## Assumptions made
- **"The sentence before and after it" is the neighbouring row in the list's own order, in the same group.** The words are in one wording file, not in pages built from files, so the real neighbour on a screen is not known to code. Marked `shortcut:` in the script; upgrade when a group is too big for its order to mean anything.
- "Approve all on this page" is the label for every group, as the round words it; the groups are screens or topics, not always pages.
- The questions are cut from the lines starting `> 1. **...**`. If the owner deletes the block (as the case study asks after he answers), the sheet is built with no questions. Run it before deleting the block.
- The count line adds ", N questions left" only when there are questions.
- `npm run approve-sheet` is a new line in `package.json` scripts: no package was installed, updated or removed (CLAUDE.md rule 5).

## Questions
- For the reviewer: the list of 32 rows holds only DRAFT rows, so "no approved row appears" is guaranteed by `tests/words.test.ts` (a row that is also approved fails there) and checked here against the approved sentences, rows and grey neighbours alike. Is that enough?
- For the owner, one step at a time: run `npm run approve-sheet`, open `private/approve.html`, press through, press Copy for the reviewer, and paste the line in chat.

## The 4D lines
- **Measured:** AI metrics: none (no AI is called). User metrics: the owner's time; the site's sheet took six minutes for 293 sentences, and this one holds 32 rows and 5 questions. I did not time it.
- **Cut, and why:** a built page to place each sentence on (this product's words are in one file, so the order of the list is the order shown); an automatic move of approved rows into the approved file (the reviewer does that, and CLAUDE.md rule 9 keeps the owner's approval in chat).
- **Left for Deploy:** feedback: whether the owner finds the sheet clear (feedback is his line in chat). Monitoring: `tests/approveSheet.test.ts` runs the sheet on the list as it is, so a changed list is built in the next `verify`. Improvement: run the sheet again after each round that adds a row.

## Closing lines
- **Out of scope this round:** moving approved rows (the reviewer does), approving the README (read where it is), the case study itself, any change to the site's own repo.
- **One failure that would surprise a junior engineer:** the owner presses Approve on row 5, then a later round deletes row 4 and the rows renumber. A tick kept by number would approve a different sentence. The tick is kept with a hash of its sentence and let go when the sentence at that number differs.
- **Did we solve the right problem?** Yes: the words were a table to read in a file and answer by number; now they are one page of buttons and one line to paste.
