# PQ-62 report: the follow-up

**Status:** DONE.

## Parts
| Part | Done | Files | Note |
|---|---|---|---|
| 1 "We fixed this" with a date | yes | `src/lib/business/followup.ts`, `src/app/report/Fixed.tsx` | customers before and after, out of how many conversations |
| 2 at least 5 conversations after it | yes | the same | |
| 3 never called fixed without a mark | yes | the same | a mark holds the quotes it was made on, and needs half of them to find its problem again |
| 4 "New since" | yes | the same | |
| 5 test with the planted fix | yes | `scripts/checkFollowUp.ts` | prints numbers only |

## Checks
As in the report of PQ-60. The planted fix, in the three final runs:

| | State | Customers before | Customers after |
|---|---|---|---|
| planted | still raised | 7 in 40 conversations | 1 in 20 |
| run 1 | still raised | 7 | 1 |
| run 2 | still raised | 8 | 1 |
| run 3 | still raised | 7 | 1 |

## Screenshots
None.

## Checker
Together with PQ-60: NOT READY. Both faults are corrected: a mark could move to another problem after a second reading, and conversations without a date were left out without a word. Now the page counts them, and says nothing about a problem when one of its own conversations has no date.

## Live runs
None.

## New wording (DRAFT)
The rows of PQ-62 in `docs/WORDS-TO-APPROVE.md`.

## Assumptions made
- A conversation on the day of the fix counts as after it.
- "New since" needs 20 earlier conversations without the problem. The plan names no number. A smaller set never shows it.

## Questions
- For the owner: is 5 conversations enough for "Not raised since"? With a rare problem it can be chance.

## The 4D lines
- **Measured:** the table above, an AI metric on invented conversations.
- **Cut, and why:** a chart over time, because two numbers say it.
- **Left for Deploy:** a reminder to add new conversations some weeks after a fix.

## Closing lines
- **Out of scope this round:** telling why a problem stopped.
- **One failure that would surprise a junior engineer:** silence is no proof. Without enough later conversations, "nobody mentions it" means nothing.
- **Predicted against actual:** nothing was predicted.
- **Did we solve the right problem?** Yes: it answers "did our fix work?" and admits when it can't.
