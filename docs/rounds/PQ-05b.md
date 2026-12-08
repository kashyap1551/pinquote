# PQ-05b — New held-out calls the prompt has never seen, before the run

Written by the reviewer, 2026-12-08. Start from `main` after pull request PQ-05 is merged: `git switch main && git pull --ff-only && git switch -c pq-05b-set-b`. **No AI call.** No package installed. Never read `.env*`. Commit by named files, messages starting "PQ-05b". Push the branch; do not merge. New sentences a person will read are DRAFT.

**The prompt does not change in this round.** Its hash stays `f875b9d90771`; a test checks it.

**Done when:** the four new calls and their key (set B) are in the repo; a live run scores set B apart, against the bars in part C; the answers to PQ-05's three questions are recorded and built; the dry run shows the planned calls and the unchanged hash; `npm run verify` and `npm run e2e` exit 0; GitHub's checks are green; the report is written.

## Why this round

PQ-05's report raised a fair point: the four held-out calls already pass with the old prompt, and the new rubric's examples describe problems those calls also raise. A pass there would prove little. The fix has to come **before** the run, so the reviewer wrote four new calls about **different problems**, keyed them, and put them in the repo without showing them to the prompt.

## The files (the reviewer's, untracked; commit them in part A)

`fixtures/day0/set-b/`: `c13-ines.txt`, `c14-daniel.txt`, `c15-priya.txt`, `c16-marco.txt` and `key-b.json`. Same product (Billow), same interviewer, same line rule as the first twelve (L1 is the file's third line). The key uses the schema of `fixtures/day0/key.json`: 4 calls, 9 planted findings on 7 new themes (T11 to T17), all held out, plus one interviewer suggestion and three traps.

**Do not edit them.** If a file breaks a rule of the format, stop and say so in the report; the reviewer fixes it.

## A. Records (one dated line each in `docs/DECISIONS.md`)

1. **The reviewer merged PQ-05.**
2. **Answer to PQ-05's question 1:** the reviewer wrote four new held-out calls (set B) about problems the rubric's examples do not describe, keyed them before any run of prompt `f875b9d90771`, and the prompt does not change for them. Set B is scored apart.
3. **Answer to question 2:** severity agreement is read on pains, requests and churn risks only. Praise has no severity and leaves the count, in both sets.
4. **Answer to question 3:** in a tie in the key's ranking, either of the tied themes counts.
5. Commit `fixtures/day0/set-b/` and this round file with these records.

## B. What to build (tests first)

1. **Set B in the run.** `npm run day0` also reads the four set B calls through the same extraction step and prompt. Their findings are scored apart: recall, precision, lines, kind and severity.
2. **The first twelve stay comparable with run 2.** Grouping and the ranking of themes use the first twelve calls only, as today. Set B's findings are not grouped and do not change the twelve's ranking or score.
3. **Severity counts** leave praise out (record 3), for the twelve and for set B. The results say how many findings each severity figure is read on.
4. **The results file** gets a set B section with its own bars (part C), each marked PASS or FAIL, and the findings that missed, with their lines.
5. **Guards:** a test that no line of a set B call appears in any prompt text; a test that the prompt hash is `f875b9d90771`.
6. **The dry run** prints the planned calls (16 extractions and 1 grouping, or say what it is), the hash, and a cost of $0 on the free model.

## C. Set B's bars (copy them into the results file's head before any run)

| Bar | Set B (9 findings, 8 with a severity) |
| --- | --- |
| Found (recall) | at least 8 of 9 |
| Kind as in the key | at least 8 of the found |
| Severity as in the key | at least 7 of the found that have a severity |
| Lines | as PQ-03's held-out rule |
| Findings not in the key (precision) | as PQ-03's held-out rule; a trap or the interviewer's suggestion counted as a finding is a miss |
| Summaries with he/she/him/her/his/hers | 0 |

The twelve calls keep PQ-05's bars, with severity now read without praise.

## D. Checks
- Break checks (each seen red, then restored): (1) change one word of the prompt and show the hash test fail; (2) copy a set B line into the rubric and show its guard fail; (3) count praise in severity again and show its test fail.
- `npm run verify` and `npm run e2e` exit 0. Push, then wait for GitHub's checks to pass.

## E. Report (`docs/rounds/PQ-05b-report.md`) and the owner's run
- What changed, the dry run's output, and the exact commands for the owner's live run after the merge. **The builder does not run it.**
- **The 4D lines:** Measured, Cut and why, Left for Deploy.
- **Closing:** out of scope; a failure that would surprise a junior engineer; did we solve the right problem.
- Update `docs/HANDOFF.md`.

## Not in this round
Any change to the prompt, the rubric or its examples; a severity judge; the new look (PQ-06).
