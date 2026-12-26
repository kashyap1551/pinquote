# Round PQ-72 report

## Result
A chat that is saved again every month stays one customer and one conversation. Its new messages are added to the row that is there: "This chat was already here. 14 new messages were added." When code can't be sure, the row asks. Everything was tested on invented files. Real exports of two phones were not at hand.

## Items
| Item | State | Where |
|---|---|---|
| 1. A longer file makes the conversation longer, and it can be undone | Done | `src/lib/business/again.ts` compares, `src/live/files.ts` puts them together. Undo: "No, another conversation" |
| 2. What was read stays, only the new part is read | Done | `piecesOf` in `src/live/business.ts`. Up to 6 older messages are sent along, more when one side would be missing. What stands only in those is not counted again |
| 3. When it isn't clear, the row asks | Done | A changed name, a new message between old ones, customers called "Customer", texts without days |
| 4. The follow-up uses the days of the messages | Done | `src/lib/business/followup.ts`. Also "First heard on", and the day beside a quote |
| 5. A call or an email thread that is added twice | Done | "The same conversation is in the list already." One line for each file, not for each part of it: two older tests now expect that |

**What a new reading costs in time:** the page says it as before, "This takes about 1 minute". For a chat that grew, one short request is sent, and one that groups the problems.

## How code decides
Two messages are one when their words, day, hour and minute are the same. Three such messages, from both sides and under the same names, make two files one chat. Without days it takes ten turns, all the same from the start. Everything between that and "nothing in common" is asked.

## Checker
It said **not ready** and found 12 faults. All are corrected, each with a test. The worst:

- Two customers who opened a chat window with the same three lines in the same minutes were put together without a question. Names in brackets count now, and "Customer" or "Speaker 2" prove nothing.
- An email thread counted with the day it began, and each paragraph counted as a message.
- Undoing the third month took back the second as well.
- After a change of the description the row still said that only new messages are read.
- A recording that was asked about could not be added at all.
- An edited message stood twice.
- "Yes, the same" on a divided chat lost the corrections of its later parts.
- A list of 60 could become 61.

Also corrected: an older fault of the same kind. Two short texts with the same polite lines and different dates in their files' names were called the same without a question.

**The corrections were not checked a second time by the round-checker.** Their tests are in `tests/again.test.ts`. To see whether these tests notice anything, ten rules were taken out one at a time: eight were noticed. The other two got a test.

## Measured
**AI metrics:** none. No paid call. The instructions are unchanged (hash 199999f37e88). **Not measured: how well the AI reads only the new part of a chat.**

**User metrics:** none.

**Speed:** 59 chats with 300 messages each, added a second time: under 0.4 seconds. One chat with 40,000 messages: 0.2 seconds.

**Checks:** `npm run verify` exit 0. All browser tests: 450 passed, 0 failed, 2 skipped. After that run only two unit tests were added.

## Assumptions made
- An edited or deleted message stays as it was first added.
- A new part after 14 silent days asks for its own result. The "won" of the old part isn't copied.
- "Undo" keeps the newer file as a conversation of its own, so that nothing is lost.

## New words, DRAFT
Eleven, marked PQ-72 in `docs/WORDS-TO-APPROVE.md`.

## Cut, and why
- Sending the old question along to close it when the new messages answer it: that would change what was already read. It stands in `docs/LIMITS.md`.
- Time zones: a chat saved in another one isn't noticed. No real file showed that it matters.

## Left for Deploy
- **Feedback:** ask the first owner to add the same chat twice, a month apart.
- **Monitoring:** nothing. The site doesn't see what is in a browser.
- **Improvement:** a paid run that compares a chat read at once with one read in two parts.
