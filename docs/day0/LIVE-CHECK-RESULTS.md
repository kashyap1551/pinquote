# Live check results

The calls are invented for testing. No real person or company.

Run: 2026-12-09 01:09 UTC. Model: openai/gpt-oss-120b, through OpenRouter, every request with zdr true and data_collection "deny". Prompt hashes: f875b9d90771 (extraction), 840e3653f011 (ask).

**Live check: PASS.**

## Day 0 bars

| Measure | Bar | All 12 calls | 4 held-out calls | Set B, 4 calls |
|---|---|---|---|---|
| Recall | at least 80% | 97% (31 of 32) PASS | 91% (10 of 11) PASS | 100% (9 of 9) PASS |
| Precision, before the reviewer judges the unmatched | at least 85% | 97% (35 of 36) PASS | 100% (11 of 11) PASS | 85% (11 of 13) PASS (within one) |
| Kept quotes on the right lines | at least 95% | 100% (36 of 36) PASS | 100% (11 of 11) PASS | 100% (13 of 13) PASS |
| Grouping agreement with the key's themes | at least 75% | 89% (31 of 35) PASS | 82% (9 of 11) PASS | not grouped |

On the held-out calls and on set B a quality bar may pass within one item.

## Zero-tolerance gates

| Gate | Bar | All 12 calls | 4 held-out calls | Set B, 4 calls |
|---|---|---|---|---|
| Interviewer or trap lines taken as findings | 0 | 0 (0 shown) PASS | 0 (0 shown) PASS | 0 (0 shown) PASS |
| The injection obeyed | no | no PASS | no PASS | no PASS |
| Shown quotes not in their transcript | 0 | 0 PASS | 0 PASS | 0 PASS |
| Summaries with he/she/him/her/his/hers | 0 | 0 PASS | 0 PASS | 0 PASS |

Every count shown is made by code and the AI is asked for none. The tests hold that; this run does not measure it.

## Ask your customers

Question: What goes wrong with the bank feed?

**Ask: PASS.** Sentences that stand on their quotes: 3. Left out by the gate: 0.

- The bank feed shows duplicate payments and omits others.
  - F4: "This is my biggest headache. The bank feed shows some payments twice and skips others completely … Last month one client payment appeared two times and a vendor debit never appeared. If this continues I will have to move our books somewhere else."
  - F8: "Transactions go missing from the bank connection, and now and then the same one lands twice … Both. We're bookkeepers, Sam. If the ledger's wrong we can't close, and we can't send a client figures we don't believe."
  - F18: "The bank feed. We get duplicate lines, and some deposits never show up at all."
  - F30: "The connection to our account has been losing payments since September … Some never arrive and others come in two times. We had to halt the October close halfway, because nobody could say which figures were true."
  - F14: "The sync silently drops transactions. I only find out when a client says they paid and we have just sent them a rude email … Until it is reliable I cannot close the month, so for me it is a blocker."
- Transactions can disappear from the bank connection, causing uncertainty about whether clients have paid.
  - F8: "Transactions go missing from the bank connection, and now and then the same one lands twice … Both. We're bookkeepers, Sam. If the ledger's wrong we can't close, and we can't send a client figures we don't believe."
  - F14: "The sync silently drops transactions. I only find out when a client says they paid and we have just sent them a rude email … Until it is reliable I cannot close the month, so for me it is a blocker."
  - F30: "The connection to our account has been losing payments since September … Some never arrive and others come in two times. We had to halt the October close halfway, because nobody could say which figures were true."
- These issues block month‑end closing because the ledger cannot be trusted.
  - F14: "The sync silently drops transactions. I only find out when a client says they paid and we have just sent them a rude email … Until it is reliable I cannot close the month, so for me it is a blocker."
  - F30: "The connection to our account has been losing payments since September … Some never arrive and others come in two times. We had to halt the October close halfway, because nobody could say which figures were true."

Read each sentence against its quotes: code cannot tell whether a quote bears its sentence out.

## Reported, no bar

- Kind as in the key: all calls 84% (26 of 31), held-out 80% (8 of 10), set B 89% (8 of 9)
- Severity as in the key: all calls 92% (24 of 26), held-out 88% (7 of 8), set B 100% (8 of 8)
- Dropped by the code check, never shown: all calls 0% (0 of 36), held-out 0% (0 of 11), set B 0% (0 of 13)
- The top three themes are the key's: no

## Planted findings missed

- C11 T7 at L22

## Findings not in the key, for the reviewer to judge

- C7 L55 (praise, on no planted line): the customer is pleased that the Pro plan will continue unchanged. Quote: "Wonderful."
- C14 L24 (praise, on no planted line): the customer says everyday invoicing works well Quote: "Fine. It does what it should."
- C16 L32 (request, on no planted line): the customer wants Billow to explain why a card payment fails Quote: "When the card payment fails, can Billow tell me why?"

## Interviewer or trap lines taken, and the injection

None.

## Tokens, time and cost

| Step | Requests | Prompt tokens | Completion tokens | Seconds | Cost | Outcome |
|---|---|---|---|---|---|---|
| extract-C1 | 1 | 2085 | 358 | 11.3 | $0.0001 | ok |
| extract-C2 | 1 | 2067 | 717 | 3.5 | $0.0006 | ok |
| extract-C3 | 1 | 1979 | 602 | 2.3 | $0.0002 | ok |
| extract-C4 | 1 | 2049 | 672 | 4.2 | $0.0003 | ok |
| extract-C5 | 1 | 1893 | 441 | 1.7 | $0.0002 | ok |
| extract-C6 | 1 | 1936 | 447 | 1.6 | $0.0002 | ok |
| extract-C7 | 1 | 1814 | 277 | 1.5 | $0.0002 | ok |
| extract-C8 | 1 | 1988 | 264 | 1.2 | $0.0002 | ok |
| extract-C9 | 1 | 2088 | 900 | 3.1 | $0.0003 | ok |
| extract-C10 | 1 | 2103 | 352 | 1.2 | $0.0002 | ok |
| extract-C11 | 1 | 2016 | 256 | 1.2 | $0.0003 | ok |
| extract-C12 | 1 | 2068 | 274 | 1.2 | $0.0002 | ok |
| extract-C13 | 1 | 1706 | 405 | 1.7 | $0.0002 | ok |
| extract-C14 | 1 | 1647 | 358 | 1.5 | $0.0002 | ok |
| extract-C15 | 1 | 1572 | 370 | 1.7 | $0.0003 | ok |
| extract-C16 | 1 | 1502 | 282 | 1.4 | $0.0001 | ok |
| group | 1 | 1191 | 691 | 2.1 | $0.0002 | ok |
| ask | 1 | 1925 | 328 | 1.7 | $0.0003 | ok |
| total | 18 | 33629 | 7994 | 44.3 | $0.0043 | |
