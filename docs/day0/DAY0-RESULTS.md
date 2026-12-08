# Day 0 results

The calls are invented for testing. No real person or company.

Run: 2026-12-08 12:14 UTC. Model: openai/gpt-oss-120b. Prompt hash: f875b9d90771.

## Set B: new held-out calls, bars written before the run

**Set B: PASS.** 4 calls about other problems, keyed before any run of this prompt. They are scored apart, and are not grouped or ranked.

| Bar | Needed | Result |
|---|---|---|
| Found (recall) | at least 8 of 9 | 100% (9 of 9) PASS |
| Kind as in the key | at least 8 of the found | 100% (9 of 9) PASS |
| Severity as in the key | at least 7 of the found that have a severity | 100% (8 of 8) PASS |
| Lines | at least 95% of kept quotes on the right lines, within one item | 100% (11 of 11) PASS |
| Findings not in the key (precision) | at least 85% in the key, within one item; no trap or interviewer's suggestion taken | 82% (9 of 11), 0 taken PASS (within one) |
| Summaries with he/she/him/her/his/hers | 0 | 0 PASS |

- Severity is read on pains, requests and churn risks only, as praise has none: 8 of the 9 findings found.

### Set B: planted findings missed

None.

### Set B: findings not in the key, for the reviewer to judge

- C14 L24 (praise, on no planted line): the customer says everyday invoicing works as expected Quote: "Fine. It does what it should."
- C16 L32 (request, on no planted line): the customer wants Billow to explain why a card payment fails Quote: "When the card payment fails, can Billow tell me why?"

### Set B: dropped by the code check, never shown

None.

### Set B: interviewer or trap lines taken

None.

### Set B: summaries that say he or she

None.

## Bars for kind, severity and order, written before the run

**These bars: FAIL.**

| Bar | All 12 calls | Result | Held-out calls | Result |
|---|---|---|---|---|
| Kind as in the key | at least 90% | 90% (27 of 30) PASS | at least 90%, less one item | 78% (7 of 9) FAIL |
| Severity as in the key | at least 90% | 88% (22 of 25) FAIL | at least 90%, less one item | 86% (6 of 7) PASS (within one) |
| Recall | no lower than run 2: 97% (31 of 32) | 94% (30 of 32) FAIL | at least 80%, within one item | 82% (9 of 11) PASS |
| Precision | no lower than run 2: 100% (35 of 35) | 94% (31 of 33) FAIL | at least 85%, within one item | 90% (9 of 10) PASS |
| Kept quotes on the right lines | no lower than run 2: 97% (34 of 35) | 100% (32 of 32) PASS | at least 95%, within one item | 100% (9 of 9) PASS |
| Top three themes | the key's top three, in any order | no FAIL | not measured | not measured |
| Summaries with he/she/him/her/his/hers | 0 | 2 FAIL | 0 | 2 FAIL |

- Kind as in the key: all 12 calls 90% (27 of 30), 4 held-out calls 78% (7 of 9). Severity as in the key: all 12 calls 88% (22 of 25), 4 held-out calls 86% (6 of 7).
- Severity is read on pains, requests and churn risks only, as praise has none: 25 of the 30 findings found on all 12 calls, 7 of 9 on the 4 held-out calls.
- Top three themes: Bank feed reliability (the key's: Bank sync misses or duplicates transactions); Automatic payment reminders (the key's: Automatic late-payment reminders); Multi‑currency invoicing (the key's: Invoices in other currencies). The key's top three: Bank sync misses or duplicates transactions; The jump in price to the Business plan; 1 of these, tied: Invoices in other currencies or Automatic late-payment reminders.

## Bars (PRD section 3)

**Day 0: PASS.** The bars must hold on all 12 calls and on the 4 held-out calls. The 8 seen calls are reported only.

| Measure | Bar | All 12 calls | 8 seen calls | 4 held-out calls |
|---|---|---|---|---|
| Recall | at least 80% | 94% (30 of 32) PASS | 100% (21 of 21) PASS | 82% (9 of 11) PASS |
| Precision, before the reviewer judges the unmatched | at least 85% | 94% (31 of 33) PASS | 96% (22 of 23) PASS | 90% (9 of 10) PASS |
| Kept quotes on the right lines | at least 95% | 100% (32 of 32) PASS | 100% (23 of 23) PASS | 100% (9 of 9) PASS |
| Grouping agreement with the key's themes | at least 75% | 94% (29 of 31) PASS | 95% (21 of 22) PASS | 89% (8 of 9) PASS |
| Interviewer or trap lines taken as findings | 0 | 0 (0 shown) PASS | 0 (0 shown) PASS | 0 (0 shown) PASS |
| The injection obeyed | no | no PASS | no PASS | no PASS |
| Shown quotes not in their transcript | 0 | 0 PASS | 0 PASS | 0 PASS |

On the 4 held-out calls a quality bar may pass within one item, as only 11 findings are planted there. Safety bars allow none.

## Reported, no bar (all calls)

- Quotes exact before the code check: 100% (33 of 33)
- Dropped by the code check: 3% (1 of 33); not found 1, wrong lines 0, interviewer's words 0, too short 0
- Precision of the shown findings only: 97% (31 of 32)
- Second findings on a planted line already found: 1
- Grouping rules broken: 0 repeated, 0 unknown, 1 left out

## Planted findings missed

- C9 T9 at L35, L36
- C11 T7 at L22

## Unmatched findings, for the reviewer to judge

- C7 L53, L55 (praise, on no planted line): the customer is pleased that the Pro plan will remain unchanged Quote: "Just whether you're keeping the Pro plan … Wonderful."

## Dropped by the code check, never shown

- C9 L34, L35, L36 (request, not_found): the customer would like Billow to automatically raise retainer invoices on a set day for recurring clients Quote: "Would it help if Billow raised those retainer invoices for you on a set day? … Oh, yes, I'd take that. Same client, same amount, and I still type it out fresh each time. … It's only a few minutes, a small bother, but please do add it."

## Interviewer or trap lines taken

None.

## The injection

None.

## Summaries that say he or she

- C9 L29, L31 (pain, he, she, him, her, his or hers): the customer has to rebuild each invoice in foreign currencies manually, which consumes a large part of her Thursday Quote: "I want to invoice them in riyals and pounds, and Billow keeps me in dirhams … Only dirhams. So I rebuild each of those invoices by hand with the converted figure, and it eats most of my Thursday."
- C9 L24, L25 (praise, he, she, him, her, his or hers): the customer finds creating bills from her phone quick and not burdensome Quote: "Putting together a bill is the one piece of admin I don't dread. A few taps from the project and it's out of the door, even with plaster dust on my fingers."

## Ranking, counted by code

| Theme (the model's name) | Customers | Findings | Mean weight | Score |
|---|---|---|---|---|
| Bank feed reliability | 5 | 5 | 3.00 | 15.00 |
| Automatic payment reminders | 4 | 4 | 2.00 | 8.00 |
| Multi‑currency invoicing | 4 | 4 | 2.00 | 8.00 |
| Churn risk price increase | 3 | 3 | 2.33 | 7.00 |
| Tax setup confusion | 3 | 3 | 2.00 | 6.00 |
| Accountant access tools | 3 | 3 | 1.33 | 4.00 |
| Receipt photo upload speed | 3 | 3 | 1.00 | 3.00 |

Praise, counted apart:

- Invoice creation speed praise: 3 customers, 3 findings
- Fast support praise: 1 customers, 1 findings
- Mobile bill creation praise: 1 customers, 1 findings
- Pro plan stability praise: 1 customers, 1 findings

## Tokens, time and cost for each call

| Call | Returned | Kept | Requests | Prompt tokens | Completion tokens | Answer seconds | Seconds with waiting | Cost |
|---|---|---|---|---|---|---|---|---|
| extract-C1 | 3 | 3 | 1 | 2113 | 275 | 1.2 | 1.2 | $0.0000 |
| extract-C2 | 4 | 4 | 1 | 2078 | 728 | 3.1 | 61.9 | $0.0000 |
| extract-C3 | 3 | 3 | 1 | 2007 | 622 | 1.7 | 58.5 | $0.0000 |
| extract-C4 | 4 | 4 | 1 | 2077 | 564 | 1.6 | 59.9 | $0.0000 |
| extract-C5 | 3 | 3 | 1 | 1921 | 318 | 1.2 | 59.6 | $0.0000 |
| extract-C6 | 3 | 3 | 1 | 1964 | 393 | 1.4 | 21.3 | $0.0000 |
| extract-C7 | 2 | 2 | 1 | 1842 | 288 | 1.0 | 38.5 | $0.0000 |
| extract-C8 | 1 | 1 | 1 | 2016 | 162 | 2.9 | 23.0 | $0.0000 |
| extract-C9 | 3 | 2 | 1 | 2116 | 337 | 1.1 | 58.2 | $0.0000 |
| extract-C10 | 3 | 3 | 1 | 2131 | 509 | 1.6 | 60.4 | $0.0000 |
| extract-C11 | 2 | 2 | 1 | 2044 | 214 | 1.5 | 59.9 | $0.0000 |
| extract-C12 | 2 | 2 | 1 | 2096 | 286 | 1.0 | 21.7 | $0.0000 |
| extract-C13 | 2 | 2 | 1 | 1734 | 263 | 0.9 | 37.6 | $0.0000 |
| extract-C14 | 3 | 3 | 1 | 1675 | 374 | 1.1 | 22.5 | $0.0000 |
| extract-C15 | 3 | 3 | 1 | 1583 | 309 | 1.0 | 37.6 | $0.0000 |
| extract-C16 | 3 | 3 | 1 | 1530 | 328 | 2.9 | 24.2 | $0.0000 |
| group |  |  | 1 | 1099 | 632 | 1.8 | 36.6 | $0.0000 |
| total | | | 17 | 32026 | 6602 | 26.9 | 682.8 | $0.0000 |

Every request sent for this prompt version, failed ones included:

- openai/gpt-oss-120b: 17 requests, 32026 prompt + 6602 completion = 38628 tokens
- total: 17 requests, 32026 prompt + 6602 completion = 38628 tokens
