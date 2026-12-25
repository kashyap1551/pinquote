# PQ-60 report: the business report on the screen

**Status:** DONE.

## Parts
| Part | Done | Files | Note |
|---|---|---|---|
| 1 example company | yes | `src/app/example/`, `src/demo/rotaplum*.json`, `scripts/makeExample.ts` | the saved answers of final run 1 of PQ-59; no code, no AI call |
| 2 own conversations | yes | `src/app/report/`, `src/app/api/business/`, `src/live/{business,files,run,workStore}.ts` | one request for each conversation, 4 at a time; saved after each |
| 3 the report | yes | `src/app/report/Report.tsx`, `src/live/reportText.ts` | at most 5 main problems, two quotes and a button for all |
| 4 "This is wrong" | yes | `src/app/report/Wrong.tsx`, `src/live/notes.ts` | kept in the browser and in the download |
| 5 download and page to print | yes | the same | |
| 6 old features kept | yes | `src/app/Chrome.tsx` | the old demo is linked from the footer |

## Checks
- `npm run verify`: exit 0, 802 tests.
- `e2e/report.e2e.ts`: 16 of 16 passed, at computer and phone width. The full browser suite ran once for PQ-60 to PQ-62: 20 failures, all from the new link in the footer, corrected and run again without a failure.

## Screenshots
Looked at on this Mac, not committed.

## Checker
Verdict: NOT READY, 19 points for the three rounds PQ-60 to PQ-62. Corrected, each of the first 16 with a test:

- A colleague named in a file's name reached the report as part of the customer's name.
- A mark could move to another quote when the conversations were read again. A quote's id is now made from its own words.
- "Delete everything" during a run did not stop it. Now nothing more is sent.
- An answer made with the old description was kept under a new one.
- One request that took too long stopped the whole run. Now it loses one conversation.
- With problems seen with one person only, the page said that there was nothing. It now says what is true.
- Addresses and phone numbers in the description were sent, although the page said they are removed.
- "Support Maria" was taken for a label and not hidden.
- Two tabs paid twice. The second one now waits.
- The browser said "Ready" for conversations that the server refuses.
- The daily cap on AI calls showed up as "Try again" for every conversation. It now stops the run with its own sentence.
- The row of a file did not show who is on our side.
- Smaller ones: a mark on a good answer was missing in the download, the keyboard lost its place, a repeated quote was called "not found".

Left:

- **The cap.** The default of 200 AI calls a day for each server allows about 3 reports of 60 conversations. It protects the money, so it was not raised. `AI_DAILY_CALL_CAP` changes it.
- **A colleague who is missing in the team list** counts as a customer. The row now shows both sides, but nobody is asked.
- `src/demo/rotaplum-lines.json` does not say inside itself that it is invented. The page and `fixtures/rotaplum/README.md` say it.

## Live runs
None.

## New wording (DRAFT)
Every sentence of PQ-60 in `docs/WORDS-TO-APPROVE.md`, with where it shows.

## Assumptions made
- The report is kept in the browser's storage, like the results of "Add calls". It has its own "Delete everything".
- Four conversations are read at the same time.

## Questions
- For the reviewer: none.
- For the owner: is the limit of about 3 full reports a day right for the first weeks?

## The 4D lines
- **Measured:** AI metrics only, those of PQ-59. No user has seen it.
- **Cut, and why:** accounts and sharing, because the plan leaves them out.
- **Left for Deploy:** counts that several servers share; how often people press "This is wrong", which nobody but they can see today.

## Closing lines
- **Out of scope this round:** new words for the home page (PQ-65).
- **One failure that would surprise a junior engineer:** the finished report replaces the form, so code of the form that runs "after the report" runs in a page that is already gone.
- **Predicted against actual:** nothing was predicted.
- **Did we solve the right problem?** A visitor can now see the whole value in one page without typing. Whether owners trust it needs real owners.
