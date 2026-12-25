# PQ-59 report: the AI finds 9 of 10 planted problems, in each of three runs

**Status:** DONE. All four pass marks hold in each of the three final runs.

## The final runs

All 60 invented conversations, three times, with the instructions `199999f37e88` and Claude Haiku 5.5 (high effort for reading, medium for grouping). Instructions and models were frozen in `7518ff2`; the runs were made and scored with the code of `90b5387`.

| Check | To pass | Run 1 | Run 2 | Run 3 |
|---|---|---|---|---|
| Quotes shown that are not in the conversation | 0 | 0 of 109 | 0 of 114 | 0 of 111 |
| Planted problems found | at least 8 of 10 | 9 | 9 | 9 |
| Conversations with nothing wrong used for a main problem | at most 1 of 20 | 0 | 1 | 0 |
| Fix placed correctly | at least 7 of 10 | 9 | 8 | 9 |
| Cost | | $0.0567 | $0.0577 | $0.0572 |
| Seconds, 12 requests at once for all three | | 144 | 151 | 157 |

The product uses run 1. Run 2 scored lowest and runs 1 and 3 are equal, so the middle one is either of these; the earlier was taken, before any of the three reports was looked at.

## What these numbers do not say

- **The same AI family wrote the conversations, the planted answers and much of this product.** Real conversations are messier. This is no test with users.
- "0 quotes not in the conversation" is a property of the code, which drops every other quote. It says nothing about how often the AI invents. In these runs code dropped none.
- A good answer taken from a conversation with nothing wrong is not counted as a false alarm. Only its use as evidence of a problem is.
- One planted problem was missed in each run. For all 60 the scoring prints totals only, so this report cannot say which.
- The first try of the final runs stopped at "too many requests" before anything was scored. After it only the pacing was changed: one limit for all runs, more patient retries.

## Round 1, to choose the instructions and the model

8 of 8 paid runs used, $0.44 in all.

| Instructions | Model | Marks passed | Cost |
|---|---|---|---|
| first version | Claude Haiku 5.5, medium | 4 of 4 | $0.0172 |
| first version | Claude Sonnet 5.6 | 4 of 4 | $0.2937 |
| first version | gpt-oss-120b, the open model in use | 1 of 4 | $0.0152 |
| second version | Claude Haiku 5.5, medium | 3 of 4 | $0.0154 |
| second version | Claude Haiku 5.5, high | 4 of 4 | $0.0273 |
| second version | Haiku high for reading, medium for grouping: chosen | 4 of 4 | about the same |
| second version | Haiku high for reading, Sonnet for grouping | 4 of 4 | $0.0456 for the grouping |
| second version | the chosen one again | 3 of 4, then 4 of 4 after a fault in our own rule was fixed | $0.0194 |

## Parts

| Part | Done | Files |
|---|---|---|
| 1 scoring first | yes, `022c942`, before any AI code | `src/lib/day0/rotaplumScore.ts` |
| 2, 3 the two requests | yes | `src/lib/business/analyse.ts`, `src/lib/ai/businessPrompts.ts` |
| 4 rules in code | yes, after the checker | `src/lib/business/report.ts`, `team.ts` |
| 5 command and ledger | yes | `src/lib/day0/night.ts`, `rotaplumEval.ts` |
| 6 round 1 | yes | table above |
| 7 freeze, three runs | yes | table above |

## Checker

Verdict: NOT READY, with 13 faults and 5 remarks on the scoring. Changed since, after the final runs had ended and without touching the instructions or the models:

- **Names of our people** could reach a quote or a title: small letters, a missing accent, a short last name, a person chosen by hand. They are hidden now, in quotes too, with a test that searches the whole example.
- **The one-person rule** could be escaped by the place the AI gave the fix, and counted whoever opened the call instead of whoever spoke. Both are corrected.
- **The money:** two paid commands at once could each count only their own requests. The ledger now has a lock, and a request is written down before it leaves.
- **Facts beside a name** ("Setup takes three days, ask Grace") were cut from what the AI is told. They stay, without the name. For Rotaplum the text is the same, letter for letter.
- **Titles** lose the AI's counts and its guesses about he and she.
- **The scoring was too kind in one case:** a one-person problem that also sat inside a problem of the business still counted as found. It no longer does.

The saved answers were scored again with all of this: the same totals in all three runs.

Left as it is: a customer's plain question counts as "a customer who is hurt", so two promises and one question can make a problem; the freeze covers instructions, model and effort, and not the rest of the code, which is why the commit is named above.

## Checks

- `npm run verify`: exit 0, 756 tests at `90b5387`; 788 with the corrections and PQ-60.
- `7518ff2` was committed with one failing test. `| tail` had hidden the exit code. Corrected in the next commit.

## The 4D lines

- **Measured:** AI metrics above. User metrics: none.
- **Cut, and why:** Sonnet, which scored the same at many times the price.
- **Left for Deploy:** the same check on real conversations that a company agrees to share, with "This is wrong" as the count of what people reject.

## Closing lines

- **One failure that would surprise a junior engineer:** a rule "held in code" that reads a label the AI chose is not held in code.
- **Did we solve the right problem?** Yes: this was the question that could have ended the plan.
