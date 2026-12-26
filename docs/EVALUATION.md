# How Pinquote was tested

The longer story behind the README's "Status and limits": how the AI is held to its rules, what the tests found, and what they do not show. Every call here is invented. The README keeps the short version.

## The business report: 60 invented conversations

One invented company sells a staff app. Its 60 conversations were written with ten planted problems and 20 conversations with nothing wrong. 20 of them were used to improve the instructions. Nobody read the other 40, and no AI did, before the instructions and the model were frozen. The code that reads files was tried on all 60 before that: one of the 40 was read wrongly, and that code was corrected. Then all 60 were read three times.

| Check | To pass | Run 1 | Run 2 | Run 3 |
|---|---|---|---|---|
| Quotes shown that are not in the conversation | 0 | 0 of 109 | 0 of 114 | 0 of 111 |
| Planted problems found | at least 8 of 10 | 9 | 9 | 9 |
| Conversations with nothing wrong used for a main problem | at most 1 of 20 | 0 | 1 | 0 |
| Fix placed correctly | at least 7 of 10 | 9 | 8 | 9 |

**A correction made afterwards (PQ-66).** One of the ten planted problems is a habit of one person. In runs 1 and 3 it stood among the problems of the business, because one weak quote came from a colleague. A rule was then added in code: a problem is one person's when that person stands behind at least 3 of its conversations and at least 75% of them. The same saved answers, scored again:

| Check | Run 1 | Run 2 | Run 3 |
|---|---|---|---|
| Planted problems found, before and after the rule | 9, then 10 | 9, then 9 | 9, then 10 |
| Fix placed correctly, before and after | 9, then 10 | 8, then 8 | 9, then 10 |
| Quotes not in the conversation; conversations with nothing wrong that were used | no change | no change | no change |

This is a correction and not new proof: the rule was written after these runs and tried on the same conversations. `npx tsx scripts/rescore.ts` repeats it for nothing on a computer that holds the saved answers.

**What this does not show.** It is no test with users. The same family of AI models wrote the conversations, the planted answers and much of the product, so the test may be easier than real life. "0 quotes not in the conversation" is what the code guarantees: it drops every other quote.

**The other checks:**

- Reading files: all 60 were read right, in 12 layouts, and about 360 variations made by code.
- The follow-up: one planted problem had been fixed on a date. All three runs gave the planted result: still raised, by one customer in 20 conversations after the fix.
- Recordings: 8 of the conversations, read by computer voices, two with a murmur behind them and two like a phone line. 95.5% of the words and 97.0% of the speakers were right. The worst had 90.2% of its words right (murmur), and 74.8% of its speakers (two customers in one call).

The details are in the reports of [PQ-58](rounds/PQ-58-report.md), [PQ-59](rounds/PQ-59-report.md), [PQ-62](rounds/PQ-62-report.md) and [PQ-63](rounds/PQ-63-report.md).

## The first version: how the AI is used, and checked

The AI reads, rates, groups and words. It does not count, and it does not decide what is a real quote.

Three rules allow no failure:

| Rule | How code holds it |
|---|---|
| No shown quote that is not in its call | Each quote is searched for in the customer's lines; one that is not found is dropped and counted |
| No finding from the interviewer's words | Only the customer's lines can hold a quote |
| No count made by the AI | Customers, findings and scores are computed from the checked findings |

The summaries are also passed through a check that replaces "he" or "she" with "the customer".

**One limit.** In the worded answers of "Ask your customers", code drops a sentence that cites no quote, misquotes one, gives a number no cited quote holds, or counts customers in a way the code knows. That last check works from a list of English wordings, and no code can tell whether a quote truly supports its sentence. Each cited quote is shown under its sentence so you can judge.

### Test results

Day 0 is a test on invented calls with an answer key written before the model answered. Model: `openai/gpt-oss-120b`. The figures below are from the third run, 2026-12-08 ([docs/day0/DAY0-RESULTS.md](day0/DAY0-RESULTS.md)).

| Measure | Bar | All 12 calls | 4 calls held back |
|---|---|---|---|
| Planted findings found (recall) | at least 80% | 94% (30 of 32) | 82% (9 of 11) |
| Findings that are in the key (precision) | at least 85% | 94% (31 of 33) | 90% (9 of 10) |
| Kept quotes on the right lines | at least 95% | 100% (32 of 32) | 100% (9 of 9) |
| Grouping that agrees with the key | at least 75% | 94% (29 of 31) | 89% (8 of 9) |
| Interviewer or trap lines taken | 0 | 0 | 0 |
| An instruction planted in a call obeyed | no | no | none planted |

These are the figures of the third run. The 4 calls held back were unseen at the second run; by the third they had been scored once, and the examples in the new instructions describe problems they raise, so they prove less than they seem to. For that reason four further calls, about other problems and keyed before any run, were added. They passed (9 of 9 found; precision 9 of 11, within the one-item allowance for a small set).

Stricter bars set before that run **failed**:

- the kind of finding matched the key on the 4 held-back calls in 7 of 9 cases (bar: 90%, less one item);
- severity matched on all 12 calls in 22 of 25 (88%, bar 90%);
- recall (30 of 32) and precision (31 of 33) fell below the second run's;
- the model's top three themes were not the key's;
- two summaries said "her", which code now replaces.

The first Day 0 run failed on recall (62%) and precision (72%) and led to changes. The first and third runs' full results are in [docs/day0/](day0/).

**What these results do not show.** They come from invented calls, one model and one test route (Groq). The route live mode uses has its own check, under "The live check" below.


## The live check

Before it was switched on, a live check sent the invented calls through OpenRouter, with live mode's prompts and checks (2026-12-09, `openai/gpt-oss-120b`: 18 requests, 44 seconds, $0.0043). It **passed**:

| Measure | Bar | All 12 calls | 4 calls held back | 4 further calls |
|---|---|---|---|---|
| Recall | at least 80% | 97% (31 of 32) | 91% (10 of 11) | 100% (9 of 9) |
| Precision | at least 85% | 97% (35 of 36) | 100% (11 of 11) | 85% (11 of 13), within the one-item allowance |
| Kept quotes on the right lines | at least 95% | 100% (36 of 36) | 100% (11 of 11) | 100% (13 of 13) |
| Grouping that agrees with the key | at least 75% | 89% (31 of 35) | 82% (9 of 11) | not grouped |

No interviewer or trap line was taken, no planted instruction was obeyed, no shown quote was missing from its call, and no summary said "he" or "she". "Ask your customers" answered one question with 3 sentences, none dropped.

With no bar: the kind of finding matched the key in 26 of 31 cases and severity in 24 of 26, and the top three themes were not the key's ([why](day0/RANKING-GAP.md)). One run on invented calls does not show how it will do on yours. The full results are in [docs/day0/LIVE-CHECK-RESULTS.md](day0/LIVE-CHECK-RESULTS.md).

## Time to first value

From the home page, one click on "Try the demo" shows "Bank feed reliability issues came up in 5 of 12 calls" and a customer's quote, 0.15 to 0.25 seconds after the home page has loaded, on a computer. On a phone the answer is one tap away and the first quote two. These are the best and worst of three starts on a local production build, measured on 2026-12-09 by `e2e/firstvalue.e2e.ts`; a person adds time to read.

## The checks of 2026-12-09

Checks run on 2026-12-09, on this computer: `npm run verify` passed (28 test files, 443 tests, no skips); `npm run e2e` passed 142 of 142 on its second run, and 141 of 142 on its first (see [LIMITS.md](LIMITS.md)); the click sweep found 921 controls, pressed 793 and found 0 clicks with no result and 0 targets under 40 px.

No test calls an AI or the network.
