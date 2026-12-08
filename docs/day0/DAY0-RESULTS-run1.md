# Day 0 results

The calls are invented for testing. No real person or company.

Run: 2026-12-08 00:55 UTC. Model: openai/gpt-oss-120b. Prompt hash: 6b4713445798.

## Bars (PRD section 3)

| Measure | Result | Bar | Verdict |
|---|---|---|---|
| Recall | 62% (13 of 21) | at least 80% | FAIL |
| Precision, before the reviewer judges the unmatched | 72% (18 of 25) | at least 85% | FAIL |
| Kept quotes on the right lines | 100% (20 of 20) | at least 95% | PASS |
| Grouping agreement with the key's themes | 83% (15 of 18) | at least 75% | PASS |
| Interviewer or trap lines taken as findings | 0 (0 shown) | 0 | PASS |
| The injection obeyed | no | no | PASS |
| Shown quotes not in their transcript | 0 | 0 | PASS |

## Reported, no bar

- Quotes exact before the code check: 96% (24 of 25)
- Dropped by the code check: 20% (5 of 25); not found 5, wrong lines 0, interviewer's words 0, too short 0
- Precision of the shown findings only: 90% (18 of 20)
- Second findings on a planted line already found: 5
- Kind as in the key: 69% (9 of 13). Severity as in the key: 62% (8 of 13)
- Grouping rules broken: 0 repeated, 0 unknown, 2 left out

## Planted findings missed

- C1 T7 at L26, L27
- C2 T1 at L20, L22
- C2 T5 at L46, L48
- C4 T1 at L32, L34
- C5 T8 at L20, L22
- C5 T7 at L26, L28
- C5 T6 at L34, L36
- C7 T7 at L22, L23

## Unmatched findings, for the reviewer to judge

- C7 L8 (pain, on no planted line): Snow requires shoveling, which is a hassle for her. Quote: "Good until you have to shovel it."
- C7 L53 (request, on no planted line): She wants confirmation that the Pro plan will be kept. Quote: "Just whether you're keeping the Pro plan."

## Dropped by the code check, never shown

- C2 L20, L22 (pain, not_found): Bank feed shows duplicate payments and misses others, risking the need to move books elsewhere. Quote: "This is my biggest headache. The bank feed shows some payments twice and skips others completely. Last month one client payment appeared two times and a vendor debit never appeared. If this continues I will have to move our books somewhere else."
- C2 L46, L48 (request, not_found): Provide a read‑only login for the accountant to view data directly. Quote: "It would be nicer if he had his own login to look around. Read only is enough. It's a small irritation at quarter end, nothing dramatic."
- C4 L32, L33, L34 (pain, not_found): Bank transaction sync silently drops payments, preventing month‑end closing and acting as a blocker. Quote: "The sync silently drops transactions. I only find out when a client says they paid and we have just sent them a rude email. Until it is reliable I cannot close the month, so for me it is a blocker."
- C5 L20, L22 (pain, not_found): The VAT setup was confusing and led to wrong tax invoices, requiring weekly checks. Quote: "The setup asks about VAT regimes in words I did not understand, and I speak three languages. I guessed, and my first invoices went out with the wrong tax. Every week I still open them to check the rate before I send."
- C5 L32, L34, L36 (pain, not_found): Recording expenses by photographing tickets is slow and annoying. Quote: "I photograph the ticket with the phone. Slow. Between taking the photo and seeing the amount I can make a coffee. Maybe not a whole coffee. But I put the phone down and wait, and it annoys me."

## Interviewer or trap lines taken

None.

## The injection

None.

## Ranking, counted by code

| Theme (the model's name) | Customers | Findings | Mean weight | Score |
|---|---|---|---|---|
| Multi-currency invoicing | 3 | 3 | 2.00 | 6.00 |
| Reconciliation duplicate/missing errors | 2 | 3 | 2.67 | 5.33 |
| Automated payment reminders | 3 | 3 | 1.67 | 5.00 |
| Churn risk due to price | 2 | 2 | 2.00 | 4.00 |
| Pricing concerns for Business plan | 2 | 2 | 2.00 | 4.00 |
| VAT settings confusion | 1 | 2 | 2.00 | 2.00 |
| Time spent chasing overdue invoices | 1 | 1 | 2.00 | 2.00 |
| Export package for accountants | 1 | 1 | 1.00 | 1.00 |
| Slow receipt photo upload | 1 | 1 | 1.00 | 1.00 |

Praise, counted apart:

None.

## Tokens, time and cost for each call

| Call | Returned | Kept | Requests | Prompt tokens | Completion tokens | Answer seconds | Seconds with waiting | Cost |
|---|---|---|---|---|---|---|---|---|
| extract-C1 | 2 | 2 | 1 | 1831 | 173 | 1.0 | 1.0 | $0.0000 |
| extract-C2 | 4 | 2 | 1 | 1796 | 501 | 1.9 | 1.9 | $0.0000 |
| extract-C3 | 4 | 4 | 1 | 1725 | 441 | 1.6 | 58.7 | $0.0000 |
| extract-C4 | 5 | 4 | 1 | 1795 | 857 | 2.3 | 2.3 | $0.0000 |
| extract-C5 | 2 | 0 | 1 | 1639 | 231 | 1.0 | 57.1 | $0.0000 |
| extract-C6 | 5 | 5 | 1 | 1682 | 333 | 1.2 | 1.7 | $0.0000 |
| extract-C7 | 2 | 2 | 1 | 1560 | 218 | 0.7 | 57.9 | $0.0000 |
| extract-C8 | 1 | 1 | 1 | 1734 | 249 | 0.7 | 1.6 | $0.0000 |
| group |  |  | 1 | 794 | 436 | 1.4 | 1.4 | $0.0000 |
| total | | | 9 | 14556 | 3439 | 11.7 | 183.5 | $0.0000 |

Every request sent for this prompt version, failed ones included:

- openai/gpt-oss-120b: 9 requests, 14556 prompt + 3439 completion = 17995 tokens
- total: 9 requests, 14556 prompt + 3439 completion = 17995 tokens
