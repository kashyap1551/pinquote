# PQ-61 report: the answer guide

**Status:** DONE.

## Parts
| Part | Done | Files | Note |
|---|---|---|---|
| 1 one card for each question | yes | `src/lib/business/guide.ts`, `src/app/report/Guide.tsx` | 11 cards for the example company |
| 2 the description's words, or "nobody has a good answer yet" | yes | the same | the fact is found in the description by code |
| 3 nothing new is written | yes | `tests/businessLive.test.ts` | a test looks for every quote and fact of the example |
| 4 different answers side by side | partly | the same | see below |
| 5 download and print | yes | `src/live/reportText.ts` | |

## Checks
As in the report of PQ-60: verify exit 0, 802 tests; `e2e/report.e2e.ts` 16 of 16.

## Screenshots
None.

## Checker
Together with PQ-60: NOT READY. Both faults in the guide are corrected: marks on good answers were missing in the download, and the sentence for an empty guide could be untrue.

## Live runs
None. The saved answers hold all it needs.

## New wording (DRAFT)
The rows of PQ-61 in `docs/WORDS-TO-APPROVE.md`.

## Assumptions made
- "Our answers differ" is said only when one answer was good and another conversation had a bad one. Code can't know whether two weak answers contradict each other: both stand on the card, without that sentence.
- What was seen with one person only has no card, because the whole team reads this page.

## Questions
None.

## The 4D lines
- **Measured:** nothing new. The guide shows moments that PQ-59 measured. How good the "good answers" are was not scored.
- **Cut, and why:** a suggested answer written by the AI, because the plan forbids a new promise, price or fact.
- **Left for Deploy:** whether teams really use it, and a way to write down the decided answer.

## Closing lines
- **Out of scope this round:** a page for each employee.
- **One failure that would surprise a junior engineer:** the best answer may stand in a conversation where nothing went wrong, so those must be read too.
- **Predicted against actual:** nothing was predicted.
- **Did we solve the right problem?** Yes for "what do we say next time"; a business without any good answer still has to decide it.
