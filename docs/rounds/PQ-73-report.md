# Round PQ-73 report

## Result
"Save a copy" puts the whole report into one file on the person's own device: description, conversations, what was read, the report, the marks and the notes. "Open a copy" reads it in another browser. A report saved in Chromium opened in WebKit with the same counts and marks. Nothing is sent. Tested on one invented report with three conversations, not on a real phone.

## Items
| Item | State | Where |
|---|---|---|
| 1. "Save a copy" | Done | `src/app/report/Copy.tsx`, `src/live/copy.ts`. At the end of the report, and at the end of the form |
| 2. "Open a copy", asks first | Done | It asks when anything is there. If the browser has no room, what was there stays, marks too. While another tab is reading, it isn't opened |
| 3. Who can read the file | Done | "The file holds your customers' words and names, and the names of your team. Whoever has the file can read them." The privacy page says it too |
| 4. The file is a stranger's | Done | `openCopy` checks size, version and shape. `trueMoments` in `src/live/business.ts` looks for every quote again and shows the conversation's own words, not the file's |
| 5. A version number and a file made today | Done | `tests/fixtures/copy-v1.json`. It is never to be made again |

## Checker
It said **not ready** and found 12 faults. All are corrected, each with a test where a test can show it. The worst:

- A small file made by hand broke the report's page, and it stayed broken after a reload. Another one froze it.
- When the browser had no room for the copy, the old report stayed but lost its marks.
- An email thread disappeared from the report after opening the copy. A long description, or a year typed with five digits, made a copy that could not be opened.
- What was read before a change was dropped, although it was paid for.
- Two real half sentences could be shown as one quote, with nothing between them.
- One quote repeated 40 times counted 40 times. One of our people could be shown as a customer.

The strict check now sits where every report passes, so it also holds for what is kept in the browser.

**The corrections were not checked a second time by the round-checker.** In its place: about 21,000 files, changed by code at random places. 5,950 were opened, the others refused. None broke the page, showed an invented quote, or took over half a second. Thirteen rules were taken out one at a time: ten were noticed, the other three got a test and are noticed now.

## Measured
**AI metrics:** none. No paid call. The instructions are unchanged (hash 199999f37e88). The saved paid runs, counted again: no mark is worse.

**User metrics:** none.

**Checks:** `npm run verify` exit 0. All browser tests on this code: 460 passed, 0 failed, 2 skipped.

## Assumptions made
- A copy takes the place of what is there. Two reports are never put together.
- The file isn't locked with a password: a lost password would lose the report.

## New words, DRAFT
Sixteen, rows 329 to 344 in `docs/WORDS-TO-APPROVE.md`.

## Not asked for, but needed
- The automatic checks on GitHub install WebKit too, or the test between two browsers can't run there. Not seen running there yet: they run when a pull request is opened.
- The search for email addresses had no limit and froze on one endless word. An address has at most 64 characters before the "@", and the search keeps to that now.
- The date field takes years from 1990 to 2099.

## Known limits
- Somebody who changes a conversation and its quote alike is not noticed. It stands in `docs/LIMITS.md`.
- A file made by hand to be slow can still take some seconds to be refused.

## Cut, and why
- A password on the file, and putting two copies together: neither was asked for, and each can lose work.

## Left for Deploy
- **Feedback:** ask the first owner to open a copy on their phone.
- **Monitoring:** nothing. The site doesn't see the file.
- **Improvement:** when the saved form changes, raise the version and keep today's test file.
