# Round PQ-76 report

## Result
The branch was read twice like a stranger would who wants to break it. Files made to do harm no longer freeze the page. Twelve of the strict reader's 15 faults were corrected, most of them in honest files that any owner could have. The list for the day of the merge is in `docs/DEPLOY.md`. All of it was tested on invented files, not with owners.

## Files made to do harm
Sixteen files were timed. Three never ended (stopped after 20 seconds): a table with 150,000 rows of one conversation, one with 65,000 conversations, and one endless word of 4 million characters. All sixteen take under 2 seconds now. Also tested: a .zip of a few kilobytes that names one large file a thousand times, HTML and formulas in names and messages, and an order to the AI inside a conversation. The tests are in `tests/hostile.test.ts`.

**What was not tried:** if the AI itself obeys such an order. That needs a paid run. PQ-68 is prepared for it.

## The strict reader
It said **not ready** and found 15 faults. The ones an ordinary owner could meet:

| Fault | Now |
|---|---|
| A colleague written "Sam T" turned a customer's "can't" into "can'[our colleague]" | An initial alone is never hidden |
| A help desk table with "Ticket #" became one conversation, with quotes under the wrong customer | More names for that column. Without one, the row asks |
| "(she/her)" behind two names became one customer called "she/her" | Common pronouns, roles and devices are no company |
| "Ana Berg" and "Berg, Ana" counted as two people, so a habit of one looked like the business | One person |
| Typing the colleague "Dana Berg" letter by letter took "Dana Foods" away for good | It comes back |
| "Dr. Ana Berg" left "Ana" visible in the report | Every part of the name is hidden |
| An .eml file of a mail program gave a confusing message | The row says what to do. Reading it is not built |

Also corrected: a chat that was added twice when one of two equal replies was deleted; a tab that wrote over what another one saved or deleted; new messages lost behind 2,000 others in a table; a stray sign in the download; two gaps in the server's guards.

Written down, not changed: a last message that is deleted and replaced in the same minute (`docs/LIMITS.md`), and reading again when a new colleague's name stands in the description (`docs/HOW-IT-WORKS.md`).

**For the owner:** a promise that only one person makes still counts for the business when others take the complaints. It fits the letter of rule 15, but perhaps not its sense.

## The second look
The same reader then checked only the corrections, and found that they had brought in **four new faults**: a table with a column "Issue" was put together wrongly, a customer with the company behind the name was taken for one of ours, a firm's name on our side took common words out of customers' sentences, and surnames such as "Das" stayed visible. All four are corrected, and four smaller gaps too, each with a test. The reader's own inputs were run again on the final code and came out right. The reader did not look a third time.

**What this says:** the rules for names and tables are the part that breaks most easily. Real files from the first owners will show more of it.

## On a phone
`/`, `/example`, the answer guide, `/report` (empty and with a report), `/demo` and `/add` at 390 and 320 px: nothing sticks out, in light and dark. The Tab key reaches every control. No real phone was used.

## Measured
**AI metrics:** none. No paid call. The instructions are unchanged (hash 199999f37e88). The saved paid runs, counted again: no mark is worse. The reader: 60 of 60 files.

**User metrics:** none.

**Checks:** `npm run verify` exit 0. The complete browser run: 461 passed, 1 failed, 2 skipped. The one that failed measures the home page's buttons and links one after the other while the page still slides in, so they could differ by a tenth of a pixel. It failed in 3 of 40 repeats. Now it measures them in one moment: 60 of 60 repeats passed, and its whole file too (24). **The complete run was not repeated after that;** nothing but this test file changed.

**Pictures:** taken again, and unchanged.

## Assumptions made
- "Berg, Ana" is Ana Berg without asking, when Ana Berg is in the team list.
- When two tabs disagree, the one that could save wins.

## New words, DRAFT
Three, rows 345 to 347 in `docs/WORDS-TO-APPROVE.md`.

## Cut, and why
- **PQ-71 could not be done.** It needs the result of the paid test of PQ-68, and the file isn't there.
- Reading .eml files: new work with its own faults. The help says how to add emails as text.
- The line "invented" inside each of the 60 example conversations. It stands in their folder's README. Changing the files would change what was tested.

## Left for Deploy
- **Feedback:** three owners, `private/PQ-74-user-test/`.
- **Monitoring:** `docs/OPERATE.md`, once a week.
- **Improvement:** the paid test first, then what stopped the owners.
