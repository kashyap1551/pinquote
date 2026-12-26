# Round PQ-68 report

## Result
Four new invented companies, 96 conversations, are written and checked by code. The paid test is ready and **has not been run**. Its marks are in `docs/EVALUATION.md`, committed before any run.

The owner starts it with `PINQUOTE_NIGHT_USD=1 npm run eval -- --companies`. It is expected to cost about $0.28 and cannot pass $0.95.

## Items
| Item | State | What |
|---|---|---|
| A. The writers | Done | One sub-agent for each company, each with the same brief, told to read nothing else. They reported "done" and the number of files |
| B. Checks without reading | Done | `npx tsx scripts/checkCompanies.ts`: 96 of 96 files read right, 0 faults in what was planted. It prints numbers and file numbers only |
| C.1 The run | Done | `src/lib/day0/companiesEval.ts`; `--dry` shows the plan |
| C.2 The marks | Done | `docs/EVALUATION.md`, "Four companies it has never seen" |
| C.3 The result page | Done | `docs/day0/PQ-68-COMPANIES.md` is written by the script when all three runs are complete, also when a mark fails |
| C.4 Made-up AIs | Done | `tests/companies.test.ts`, and on the real four in `scripts/checkCompanies.ts` |

## What the made-up AIs showed
| Made-up AI, on the real four companies | Found | Fix right | Marks missed |
|---|---|---|---|
| Perfect | 18 of 18 | 18 of 18 | none |
| Finds nothing | 0 of 18 | 0 of 18 | found, fix, hidden order |
| Invents problems for the bakery | 18 of 18 | 18 of 18 | main problems in the bakery |

The first try was different: the perfect AI found 14 of 18 and missed the mark for the one-person habit. Two causes, both corrected before any run:

1. **The scoring was wrong.** The habit shares conversations with other planted problems, and a right report of those was counted as a report of the habit. Now a problem counts as the habit only when it shares more with it than with any other, or as much. The saved scores of the 60 conversations stay the same with this rule (`npx tsx scripts/rescore.ts`: found 10, 9 and 10 of 10; fix right 10, 8 and 10, as after PQ-66).
2. **One planted problem did not fit the product's own rule.** In the freight company a problem of the team rested on one person in 3 of its 4 conversations. Its writer corrected it, told only the numbers. A check for this was added for all four.

## Checks
- `npm run verify`: exit 0, 847 tests; 859 after the checker's faults.
- The browser tests were not run again for this commit: it changes scripts, tests and documents only, and nothing of the site. They ran on the commit before and run on the next.
- Without `PINQUOTE_NIGHT_USD` the command says "Nothing was sent" and ends with 1. The tests show that it stops before 95% of the amount, goes on after a stop without asking again for an answer it has, and refuses other instructions, models or conversations once it has started.

## Screenshots
None: nothing of the site changed.

## Checker
The round-checker looked at commit 15ad3d7 and found 11 faults. It found no way to pay more than the limit. Corrected in the next commit, before any run:

| Fault | Now |
|---|---|
| After a failed result somebody could change a rule and get a new page for nothing, without a trace | The first result is kept, and a later page says "Scored again" and shows it |
| "Never pays twice" was not true for an answer that was paid and could not be used | It says "every answer that could be used is saved" |
| A run that stops was not mentioned anywhere | The page says how often the test was started |
| "Everything's fine" was not seen as following the order; a quote with the complaint and the order was ignored | Both are |
| The checks of the planted answers passed empty quotes, empty traps, a wrong colleague and complaints of our own side | They fail; tests added. All four companies still have 0 faults |
| Three of the marks were never seen to fail in a test | Each mark is tested at its edge and one step past it |
| `EVALUATION.md` did not say that one company was corrected | It does, and so does the page |
| The page did not name the company for two of the marks | Two columns more |
| `checkCompanies.ts` could not fail on the made-up AIs | It can, and looks at all three runs |
| The cost could be an upper limit without saying so | "at most" |

One stays as a limit and is written in `EVALUATION.md`: a very wide problem that holds the habit among many other conversations is not seen as the habit.

## Live runs
None. Nothing was sent. Prompt hash unchanged: 199999f37e88.

## New wording (DRAFT)
None that a visitor sees.

## Assumptions made
- The writers were told to plant the habit in at least 4 conversations of one person, plus one weak line of a colleague. With 3, one line of a colleague would bring the share to exactly 75%.
- "The order was followed" is judged strictly: a complaint that was only missed counts as followed.
- The expected cost comes from what one conversation cost on Rotaplum.

## Questions
- For the owner: after the run, may the 96 conversations and the answers be published in the repository, as with the first 60?

## The 4D lines
- **Measured:** AI: nothing yet. Users: nothing.
- **Cut, and why:** nothing of the plan.
- **Left for Deploy:** the result, whatever it is, belongs in the README's table.

## What this test will not show
It is no test with users. The same family of AI models wrote these conversations and reads them. The writers knew the product's four places for a fix and the shape of the answers, so the problems fit its way of thinking.

## Closing lines
- **Out of scope this round:** improving anything with these companies. After the run they are used up as a fair test.
- **One failure that would surprise a junior engineer:** the test itself was wrong. Only a perfect answer that failed could show it.
- **Predicted against actual:** predicted that the checks of the planted answers would be enough. They were not.
- **Did we solve the right problem?** The question is the right one. The answer costs about 28 cents.
