# PQ-66 report: a fairer report

**Status:** DONE. Every new word is a DRAFT until the owner approves it.

## Parts
| Part | Done | Files changed | Note |
|---|---|---|---|
| A one person's habit | yes | `src/lib/business/report.ts`, `CLAUDE.md` rule 15 | 3 conversations and 75%, not tuned |
| B what a clear answer goes with | yes | `report.ts`, `src/live/reportText.ts`, `src/app/wording.ts` | not for a problem whose fix is in the offer, see "Assumptions made" |
| C "A clear, true answer" | yes | `guide.ts`, `Guide.tsx`, `wording.ts`, `README.md`, `docs/HOW-IT-WORKS.md` | |
| D the page | yes | `src/app/Shell.tsx`, `src/app/report/Report.tsx` | |
| E checks | yes | `scripts/rescore.ts`, `docs/EVALUATION.md`, tests | |

## The three saved final runs, scored again (free, `npx tsx scripts/rescore.ts`)
| Check | Run 1 | Run 2 | Run 3 |
|---|---|---|---|
| Quotes not in the conversation, before and after | 0, 0 of 109 | 0, 0 of 114 | 0, 0 of 111 |
| Planted problems found | 9, then **10** of 10 | 9, then 9 | 9, then **10** |
| Nothing wrong, but used for a main problem | 0, 0 of 20 | 1, 1 | 0, 0 |
| Fix placed correctly | 9, then **10** | 8, then 8 | 9, then **10** |

No mark is worse. The rule was written after these runs and tried on the same conversations: a correction, not new proof.

## The example read sentence by sentence
A second AI reader held every sentence of the report and the guide against the 60 conversations. All counts and all quotes were right. These sentences were not fully true or not fair.

**Fixed by a rule in code:**
- "With a clear answer: 1 won, 2 lost" about the winter contract and the text messages. All those customers got a true "no". A true "no" repairs no missing offer, so the line isn't shown for such problems.
- "It's the app or nothing" stood as our bad answer, cut from a line that also held the clear one. A line with a clear answer is no longer also shown as a bad one.
- "Nobody has a good answer yet" about pay per class. The customer had an answer: we don't offer it. The card now says that the offer does not have this.
- "Seen with 2 of 4 in customer service" under wrong promises. They had only taken the complaints. For a promise, only who said it counts.
- "New since" is now "First heard on". A customer can tell us weeks later.
- "Customers asked" above words that are no question is now "Customers said". Questions come first, and quotes follow the order of the conversation.
- "2 of them lost" can sound like the reason. One line now says that it need not be.

**Left, because it is the AI's judgement. The instructions were not to be changed:**
| Sentence in the example | What is wrong |
|---|---|
| "Licence replacement feature is not offered" (mentioned once) | wrong: we have it, the other supplier doesn't |
| "Customers want Rotaplum to build schedules as a paid service" (once) | misread: the customer complains about the late setup |
| "Seeing where staff are across sites is not offered" (once) | wrong: the larger plan has it, and we said so |
| "Payroll export cost centre format fails" and "Payment posted to another customer's account" (once) | true, but both were solved in the same conversation |
| Franchise wages: "Fix in what we promise" (once) | nobody knows the answer, so "agree on an answer" fits better |
| "App asks for location even when the setting is off": its place, and the answer from the description | it is a fault of the app, and the description does not answer it |
| "Staff can't be sure when location is read" | one of the four customers was told a wrong "never" and was content |
| "Customers are not told how clock-ins behave without internet" | three others were told, and bought. The line below now shows that |
| Payroll card: "whether a real link is coming" | another question than the card's |
| Setup: 5 won calls with a clear answer | too low: the AI missed at least one more |

Three of the nine problems under "Mentioned once" are wrong. The page already says that they may be chance. It does not say that they may be misread.

## Checks
`npm run verify`: exit 0, 815 tests. All browser tests in six parts side by side: 422 passed, 0 failed, 2 skipped (they test a dialog that only a phone has, and pass there).

## Screenshots
None kept.

## Checker
The round-checker looked at commit f0d8d45 and named 8 faults. All are corrected in the next commit:

| Fault | Now |
|---|---|
| Two people who had the same conversations together counted as "almost one person" | They are two. Test added |
| A weak quote cut from the line of a clear answer counted as "without a clear answer" in the report, but not in the guide | One rule for both (`besideClear`). Test added |
| "Customers asked" stood above quotes of which only one was a question | "Customers asked" only when every quote shown is a question, else "Customers said" |
| "The offer does not have this" could stand over a fault of the product | "The fix is in the offer. A better answer alone will not solve it." |
| README and HOW-IT-WORKS did not say "or almost only", nor describe the new line | They do |
| This report pointed to a file that is not public, and held a placeholder | Corrected |

One difference stays and is meant: one known person and several unknown ones still count as one person. That was the rule before tonight, and it hides more rather than less. Two small edges stay open: an old link without its quote opens the first quote on the same lines, and a mark on a problem that moved to the last line is kept but no longer shown.

The three saved runs were scored again after these corrections: the same numbers as above.

## Live runs
None. Nothing was sent. Prompt hash unchanged: 199999f37e88.

## New wording (DRAFT)
The rows of PQ-66 in `docs/WORDS-TO-APPROVE.md`.

## Assumptions made
- The plan asks for the "with and without" line for each problem with a question. The reading showed that it is untrue where the offer itself is what is missing, so it is left out there.
- A customer's need alone says nothing about our answer. Such a call is on neither side.
- A sales call without a result says "Sales call, result not given". The plan had no label for it.
- A quote that is marked as wrong still says so under the quote. Only the button moved.

## Questions
- For the reviewer: two wrong promises, about payroll and about cancelling, are known from one salesperson each. Customers name others without a name. Today they stay problems of the business. Is that right under rule 15?
- For the owner: is the wider rule for one person what you want?

## The 4D lines
- **Measured:** AI: the saved runs again, above. Users: nothing.
- **Cut, and why:** nothing of the plan.
- **Left for Deploy:** the AI misreads single mentions. That needs new instructions and a new paid test.

## Closing lines
- **Out of scope this round:** the AI's instructions.
- **One failure that would surprise a junior engineer:** every count was right and the sentence was still untrue, because the calls on the "without" side had asked another question.
- **Predicted against actual:** the reviewer predicted that the rule catches the one-person problem in all three runs and moves no other. That is what happened.
- **Did we solve the right problem?** Yes for the statements at the top of the report. The single mentions at its end are still the weakest part.
