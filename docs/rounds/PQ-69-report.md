# Round PQ-69 report

## Result
Three invented owners go from the home page to the finished report and back the next day, at 390 and 1280 px. Every step, with where an owner would stop, is in [docs/walk/PQ-69.md](../walk/PQ-69.md). **An AI did the walking. It is not a test with users.**

| | Before | After |
|---|---|---|
| Clicks to the report: driving school, furniture shop, IT support | 10, 7, 20 | 9, 7, 13 |
| Typed words | 63, 60, 71 | 63, 60, 71 |
| Wrong customer, of 18 conversations | 8 | 2 |
| Date missing though the file has it | 3 | 0 |
| Customer service taken for a sales call | 2 | 0 |

These are user steps, counted by the test. No AI metric was measured in this round: the AI was made up, and its instructions are unchanged (hash 199999f37e88).

## Items
| Item | State | Where |
|---|---|---|
| 1. The walk | Done | `e2e/walk.e2e.ts`, `fixtures/walk/`. It also fails when a customer, a date, a kind or the number of clicks changes |
| 2. One line for each step | Done | `docs/walk/PQ-69.md`. The pictures are made again with one command and are not in git |
| 3. Clicks and words | Done | The table above |
| 4. At most 10 fixes | Done: 10 | The list in `docs/walk/PQ-69.md` |
| 5. Simpler sentences | Done: 8, and one shorter text on files | Words marked PQ-69 in `docs/WORDS-TO-APPROVE.md`. **All DRAFT** |
| 6. Every page as a picture | Done | Both widths, light and dark. Found and fixed: a choice cut on the phone, a missing triangle, a cross out of line, a date broken in two |

## Checker
The round-checker read the first version and said **not ready**. It found 18 faults, and three of them were mistakes that the fixes themselves had made. Corrected, each with a test where code can have one:

- "Bright Dental - meeting with owner" and "Harbor Foods - meeting with owner" became one customer, "owner". A name in front of "meeting with" now stays.
- "Harbor Foods won" lost its result when our person works in customer service. "Won" and "lost" now say that it was a sales call.
- The sentence about one person could stand beside a problem of another person. It now appears only for the kind of conversation that the problem came from, and not when a colleague spoke too.
- The kind did not follow the team's list when the list came after the files. It does now. What the person chose, and what is read already, stays.
- The walk checked too little. The document said more than was true about three fixes.
- Google's names with a time zone; subjects of emails that are copied, cut short or hold a word such as "Ticket"; a name for each row's choice of result, for screen readers; the place of the notice about results; a promise in it that was too strong; "Case Review Partners" cut to "Partners"; the words that had changed without a mark in the list.

Left, and written down in `docs/walk/PQ-69.md`: an email whose subject is the customer's own name, the world time in Zoom's names, and a new result that has a conversation read again. A cut-off service conversation of three lines without times is accepted as a chat. A date can still break in the rows of files.

## What was cut, and why
No new feature: another kind of download, an example closer to a small service company, a second label after "This is wrong". Each is on the list with its reason.

## Left for Deploy
A real owner has to do this walk with their own files. Where they stop is worth more than this whole page.
