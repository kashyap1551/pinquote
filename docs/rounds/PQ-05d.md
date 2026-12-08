# PQ-05d — The live run's results: record them, close the pronoun gap in code, stop tuning the prompt

Written by the reviewer, 2026-12-08. Start from `main`. **First** commit the results file the owner's run wrote: `git switch -c pq-05d-results`, then commit `docs/day0/DAY0-RESULTS.md` alone, message "PQ-05d: the owner's live run of 2026-12-08, as the code wrote it".

**No AI call.** Re-scoring reads the saved answers in `day0/` (git-ignored). If any step would call the model, stop and say so. No package installed. Never read `.env*`. Commit by named files, messages starting "PQ-05d". Push; do not merge.

**The prompt does not change.** Its hash stays `f875b9d90771`.

**Done when:** the run is recorded; no summary a user sees can say he, she, him, her, his or hers; the results are scored again from the saved answers; the miss in the top three themes is explained; `npm run verify` and `npm run e2e` exit 0; GitHub's checks are green; the report is written.

## A. Records (one dated line each in `docs/DECISIONS.md`)

1. **The reviewer merged PQ-05b and PQ-05c.**
2. **The owner's live run, 2026-12-08 12:14 UTC:**
   - Model `openai/gpt-oss-120b` on Groq's free plan.
   - 17 requests, 38,628 tokens of the 110,000 cap, about 11 minutes, $0.
3. **The results, as written before the run:**
   - Set B, the four new held-out calls: **PASS** on every bar. Precision passed within one item, at 9 of 11.
   - The PRD's Day 0 bars: **PASS**, on all 12 calls and on the 4 held-out calls.
   - PQ-05's stricter bars: **FAIL**:
     - kind on the held-out calls, 7 of 9
     - severity on all 12 calls, 22 of 25
     - recall, 30 of 32 (run 2 had 31)
     - precision, 31 of 33 (run 2 had 35 of 35)
     - the top three themes
     - two summaries in C9 that say "her"
4. **The reviewer's judgement of the unmatched findings.** All three are true findings the key does not hold, not errors:
   - C14 L24, praise, "Fine. It does what it should."
   - C16 L32, request, "can Billow tell me why?"
   - C7 L53 and L55, praise, the Pro plan kept.
   - The keys stay as written. The judgement is recorded, not scored.
5. **C9 T9 was dropped by the code check.** Its quote joined the interviewer's suggestion (L34) to the customer's lines. Dropping it was right: a missed finding costs less than an interviewer's words shown as the customer's. No change.
6. **No more prompt tuning on these 16 calls.**
   - The fresh set B passed every bar. The PQ-05 bars that failed are off by one to three items on calls the prompt has already been tuned on.
   - Chasing them would fit the prompt to this set rather than to real calls.
   - The pronoun gap is closed in code (part B), where a zero-tolerance rule belongs.

## B. The pronoun gate, in code (tests first)

1. Every summary passes through one function before it is shown or scored. It replaces:
   - "he" and "she" with "the customer"
   - "him", and "her" when no word follows it, with "the customer"
   - "his", "hers", and "her" when a word follows it, with "the customer's"
   It matches whole words in any case, and keeps a capital at the start of a sentence.
2. Tests:
   - The two C9 summaries: "…which consumes a large part of the customer's Thursday" and "…creating bills from the customer's phone…".
   - "She says the export fails", "It annoys him", "Her accountant can't log in", "The plan suits her.", "his team", "hers".
   - Words that only contain the letters stay as they are: "the", "here", "share", "there", "fisher", "Hershey".
3. A guard test: the gate is the only way a summary reaches a page, the results file or an export.
4. The results file says how many summaries were rewritten, per set. The zero-tolerance bar ("Summaries with he/she/…") is measured on what is shown, after the gate.

## C. Score again from the saved answers

1. Score the saved answers of 2026-12-08 again, with no AI call. The results file says "Scored again from the saved answers of 2026-12-08 12:14 UTC, after PQ-05d's pronoun gate".
2. **Before and after**, in the report: every bar of the three tables. Only the pronoun bars may move. If anything else moves, stop and say so.
3. **The top three themes.** Explain in the report why "The jump in price to the Business plan" ranks fourth ("Churn risk price increase", 3 customers, score 7.00) and not second. List its findings, kind, severity and customer against the key. If the cause is a bug in the code that counts, fix it with a test and score again. If it is the model's grouping or kind, record it and change nothing.
4. **Results file wording:** the top-three row shows "no FAIL", which reads like "no failure". Write "not the same FAIL" (internal file, DRAFT).

## D. Checks
- Break checks (each seen red, then restored):
  1. Let a summary skip the gate.
  2. Remove "her" before a word from the gate.
- `npm run verify` and `npm run e2e` exit 0. Push, then wait for GitHub's checks to pass.

## E. Report (`docs/rounds/PQ-05d-report.md`) and handoff
- Decide before merging; what changed; the before-and-after table.
- **The 4D lines:** Measured, Cut and why (the prompt tuning, record 6), Left for Deploy.
- **Closing:** out of scope; a failure that would surprise a junior engineer; did we solve the right problem.
- Update `docs/HANDOFF.md`. Next suggested round: PQ-06, the new look (`docs/design/`, Pinquote's violet accent), with the demo data only.

## Not in this round
Any change to the prompt or the keys; a new live run; the look.
