# Round PQ-70 report

## Result
The branch is ready for the owner's look. A reader who had never seen the code read the whole difference to `main` and found 14 faults. Twelve are corrected. Ten of them have a test; two have none: the wait between two choices of files, and the length of what is sent. Nothing is merged and nothing was paid.

## The strict reading
| Found | Now |
|---|---|
| Three customers shown only by a phone number counted as one | Each is a customer: "Customer 1 without a name". No number is shown |
| A team member's name could stand in a customer's name, from a file such as "sales Ana Ruiz Dana Foods" | Every whole name of ours is cut out |
| One more person in the list, or a space in the description, threw away readings that were paid for | Each reading remembers what it was made from. It counts as long as that is the same, and again when a change is undone or a name is typed to its end |
| One known person among eight unknown ones hid a main problem as "seen only with one person" | Only when that person had at least half of the conversations |
| One customer three times, always with the same person, stood outside the rule for one person | The rule holds from three conversations on |
| A customer who was lost and later won counted as lost | The last decided call says it |
| "Covers only two calls a month" lost its "two" in a title | "Two calls a month" is left. Counts of customers and calls are taken out everywhere |
| Two quick choices of files could get the same place in the list | No file can be chosen until the first ones are in the list |
| A description within the limit could be refused by the server | What is sent is measured too |
| Poor handling in a lost call vanished when the AI put it in no group | It stands under "Mentioned once" |
| A contact called "Added Value Ltd" was taken for WhatsApp's own line | It is somebody |
| A word that nothing used any more | Taken out |

**Not changed, and why:**
- A first name that a colleague and the customer share stays in that customer's quotes. Hiding it would hide the customer too. It stands in `docs/LIMITS.md`.
- The night tests ask for `PINQUOTE_NIGHT_USD` and not for `PINQUOTE_LIVE_GO=yes`, which rule 6 of `CLAUDE.md` names. The plans asked for it so. The owner decides.

## Checker
The round-checker read these corrections before the commit and said **not ready**. Its faults, all corrected with tests unless noted:

- A reading that was kept did not know a colleague who was added later, and a problem of the business could count as one person's. Who said it is now worked out when the report is shown.
- A half-typed name could throw away readings, or bring up a question on its first letter. That question is gone: readings come back by themselves.
- A finished report stayed when one more conversation had become ready.
- "Seven lost calls" stayed in a title, and "Two calls a month" was cut at its start.
- Only the first of two team names was cut from a customer's name, and brackets stayed behind.
- "Value Added Ltd" was still taken for WhatsApp's line.
- A sales call without a date counted as the last. One number written in two ways was two customers.
- Six sentences in the documents were no longer true.

Left, in `docs/LIMITS.md`: a customer called "Ana Silva Santos" beside our Ana Silva is shown as "Santos".

## The search for faults (part 7)
`e2e/faults2.e2e.ts` and a probe without a browser:

| Tried | What happened |
|---|---|
| The team with the keyboard only | Works. The keyboard goes to the new line, and back to the button |
| 200 names pasted at once, with 60 chats in the list | 94 ms |
| 200% zoom, and 320 px, in light and dark | **A long file name or customer without a space stuck out by 73 px. Corrected on every page** |
| WhatsApp chats in German, French, Hindi and Arabic | The right day, customer and side |
| A contact with the same first name as our person; a colleague who is missing in the list; four people | It asks, or says that nobody is on your side |
| A .zip that is cut off, empty, a photo or plain text; an empty table; a table with only its first row | Each says what to do |
| A reload while the page asks for the day | The question is still there |
| The cross beside a name on a phone | 32 px wide after PQ-69. It is 40 again |

## Measured
**AI metrics:** no new run. The three saved runs, scored again with the final code: 10, 9 and 10 of 10 planted problems found, 10, 8 and 10 fixes in the right place, 0, 1 and 0 of 20 good conversations used, no quote that is not in its conversation. Before PQ-66: 9, 9, 9 and 9, 8, 9. The rule was changed after seeing the result, so this is no new test. The follow-up says "raised" as planted, in all three runs.

**User metrics:** none. The only walk was made by an AI (PQ-69).

**Reading files:** 60 of 60 of the old files, 96 of 96 of the four new companies.

**Checks on the final code:** `npm run verify` exit 0. `npm run e2e` runs on the commit that holds this page, so its numbers stand in the text of the pull request and not here.

## New words, DRAFT
One, marked PQ-70 in `docs/WORDS-TO-APPROVE.md`: "Customer 1 without a name".

## Left for Deploy
- Feedback: three owners with their own files.
- Monitoring: nothing measures use on the live site. That is a decision about privacy, and the owner's.
- Improvement: the paid test on four companies it has never seen (PQ-68), before more is built.
