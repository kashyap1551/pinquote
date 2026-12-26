# Round PQ-74 report

## Result
The test with three real owners is ready to be sent: message, permission, plan, lines and an empty table. No owner has been asked yet. `docs/OPERATE.md` says on one page what to look at once a week and when to act. Nothing on that page was tried on the live site.

## Items
| Item | State | Where |
|---|---|---|
| 1. A test with three owners | Done, waits for approval | `private/PQ-74-user-test/`, three pages. The lines for "good enough" were set on 26 December 2026 |
| 2. The log | Done | Every AI call already wrote its line. Two were missing: how many quotes code kept and threw away, and when a limit sent somebody away. Added in `src/lib/business/handler.ts` |
| 3. Watching it | Done | `docs/OPERATE.md` |

**No customer's words and no names in a log:** `tests/businessLive.test.ts` sends an invented conversation through the real server code and the real AI client, with an answer made up in the test. It reads each line for good answers, answers that can't be used, the grouping and a used-up limit and a service that repeats what it was sent.

## Checker
It said **not ready**. Corrected:

- "Switch the paid part off in one step" named one key. There are two: recordings and "Add calls" are paid through OpenRouter.
- A request made by hand could put a name into the log, in the place of a conversation's number. Only the page's own numbers are taken now.
- The log's test had a check that could not fail, and no failure of the service in it. Both are in it now.
- The test with owners did not say that the new version isn't online yet, had no rule for a report with fewer than three problems, and stopped the watch before its own line of 20 minutes.
- Several lines of `docs/OPERATE.md` were not exact: a cost, a log line, and what is written when something fails.

**The corrections were not checked a second time.**

## Measured
**AI metrics:** none. No paid call. The instructions are unchanged (hash 199999f37e88).

**User metrics:** none. This round prepares the first ones: minutes to the first report, true problems among the first three, one thing the owner will change.

**Checks:** `npm run verify` exit 0. All browser tests: 460 passed, 0 failed, 2 skipped. They ran before the last correction in the server's code (the number of a conversation); the unit tests cover it, and the complete run of PQ-76 covers it again.

## Assumptions made
- The numbers that mean "act" are first guesses. The page says so.
- Visitors are not counted. That would need new words on the privacy page.

## New words, DRAFT
None that a visitor sees.

## Cut, and why
- An alarm by email when something fails: it would need another service. Looking once a week is enough while few people use it.

## Left for Deploy
- **Feedback:** the three owners.
- **Monitoring:** after the first month, set the numbers in `docs/OPERATE.md` again from what was seen.
- **Improvement:** keep the count of the day in a shared store. Today each server counts by itself.
