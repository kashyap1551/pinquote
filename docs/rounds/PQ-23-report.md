# PQ-23 report: the case study, short enough for the site

**Status:** DONE

Written for: the owner, who reads the case study in three minutes and approves it in one go. The case study itself is `private/CASE-STUDY-SITE.md`: it is git-ignored and not committed (CLAUDE.md rule 10), and what is committed is this report and the round file. It is DRAFT until the owner approves it.

Decide before merging:
1. Nothing in the repository changes except this report and the round file. There is no code, test or page in this round.
2. **The owner's step:** open `private/CASE-STUDY-SITE.md`, answer the 5 questions at its top (yes, no or a few words each), delete that block, and say so in chat.
3. GitHub: left to the reviewer.

## Parts
| Part | Done | Files | Note |
|---|---|---|---|
| A. The file | yes | `private/CASE-STUDY-SITE.md` (not committed) | 5 questions on top; six sections in the order and with the headings the round gives |
| B. Check | yes | none | word count, numbers and sources, the recruiter's sentence: below |
| C. Report | yes | this file | |

## The word count
The case study, from "# Pinquote" to its end: **847 words** counted by `wc -w` on the raw file, which counts the headings' `##`, the bullets' `-`, the picture's alt text and the two web addresses as words. Counted as prose only (those left out) it is **816**. Both are inside 650 to 850. The top block is not counted. The round's limits held: no date, no emoji, no em dash, none of the four named hype words (searched for), first person, and every sentence short.

## The 5 questions, and which sentence each changes
1. Did anyone outside try it or talk with you about the problem? Changes the last two sentences of "The problem" and the "Feedback" line of "What I would do next".
2. Have you felt this problem yourself at work? Adds a first sentence to "The problem".
3. Is this how you want to say it was built? Changes the last paragraph of "What I built". It also asks the owner to settle one word: the case study says he "approved the words a visitor sees", and the README and rows 30 to 32 of the word list are not approved yet.
4. Why were the PDF, the .vtt and .srt uploads, the company-size and role filters, the language check and the feedback link not built? Changes the second line of "What I cut, and why". The record gives no reason, and I did not invent one.
5. Have you read real "Ask" answers against their quotes, and is the ranking gap open? Changes the "Ask" bullet of "What I cut" and the "Improvement" bullet of "What I would do next".

From the long draft's 12 questions, these were **merged or dropped** because they do not change a sentence of the short version: the long draft's 6 (the number of test runs: now it says "the third test run" only), 8 (the Career demo story: the short version says "a walk through the demo found" and the rule, with no story of whose idea it was), 10 (the money: see below), 11 (measured on this computer: the short version uses the live-site measures instead), 12 (merged into 5), 7 (the live address: the owner has the live link on the page by his own README; **one thing for him to know: the case study names the live address and the repository, both already public in the README**), and 4 (the look, cut for length).

## Each number, and where the record shows it
| In the case study | Source |
|---|---|
| 12 invented calls; the demo calls no AI | `README.md`, "How it works" |
| First test run: 62% found, bar 80%; 5 of the 8 misses were refused quotes joined across the interviewer | `docs/DECISIONS.md` (2026-12-08, the reviewer's reading of run 1); `docs/EVALUATION.md`, last lines of "Test results" (62% recall) |
| The quote is shown in parts, each checked alone; instructions rewritten; 4 unseen calls added, bars to hold on those alone | `docs/DECISIONS.md` (2026-12-08, "Decided after seeing run 1 …") |
| A click on a theme jumped about 1,600 pixels | `docs/DECISIONS.md` (2026-12-09, PQ-15: "jumped about 1,600 px down") |
| A test presses every control on a computer and a phone and fails when a click shows nothing; no dead click | `docs/rounds/PQ-16-report.md` ("The dead-click sweep"); `docs/EVALUATION.md` ("0 clicks with no result") |
| The instructions asked for "the customer"; two summaries said "her"; code replaces them | `docs/DECISIONS.md` (2026-12-08, "summaries should not guess pronouns: PQ-05's prompt version asks for 'the customer'"); `docs/EVALUATION.md` ("two summaries said 'her', which code now replaces") |
| The three rules (quote in its call, no interviewer finding, the AI never counts) | `docs/PRD.md` ("Zero tolerance"), `docs/EVALUATION.md` |
| 94% found (30 of 32), 94% precision (31 of 33), 32 of 32 quotes on their lines | `docs/EVALUATION.md`, the third run's table, "All 12 calls" |
| Severity matched 22 of 25; the top three differ from the key; two churn risks "major" where the key says "blocker" | `docs/EVALUATION.md` (stricter bars); `docs/day0/RANKING-GAP.md`; `docs/DECISIONS.md` (2026-12-08, PQ-05d) |
| Live route: 97% found (31 of 32), 97% precision (35 of 36), 36 of 36 quotes on their lines, $0.0043 | `docs/EVALUATION.md`, "The live check" table and its first line; `docs/day0/LIVE-CHECK-RESULTS.md`. The $0.0043 is the owner's reading of the run, not checked on OpenRouter's page (see below) |
| "Several hundred unit and browser tests pass" (the record shows 460 and 152 at PQ-22); none calls an AI or the network | `docs/rounds/PQ-22-report.md`, "Checks"; CLAUDE.md rule 6 |
| "Passes every check" over the live site (158 of 158 at PQ-21) | `docs/rounds/PQ-21-report.md`, "Is live the latest?" (`npm run smoke:live`) |
| One click on a computer, two on a phone; 0.45 to 0.61 seconds on the live site | `docs/rounds/PQ-21-report.md`, "The first minute" (the smoke's best and worst of three starts, desktop live) |
| One browser test still fails now and then, cause not found | `docs/LIMITS.md` ("Known limits"); the PQ-22 report (it failed once in the checker's full run) |
| Cut from the start: audio transcription, call-tool integrations, team accounts and a database; scored on impact and ease; lowest on ease | `docs/PRD.md` section 2 (impact × feasibility: feasibility 3, 3 and 4, marked "Out"); `docs/PRFAQ.md` ("What is out of scope") |
| Planned and not built: the PDF, .vtt and .srt, company-size and role filters, the language check, the feedback link | `docs/LIMITS.md`, "Not built yet" (it also lists "AI judges", which the short version leaves out for length) |
| An unbounded wait after "too many requests"; answers that open below the fold | `docs/rounds/PQ-16-report.md` ("up to 10 minutes, 8 times, no deadline of its own"); `docs/rounds/PQ-21-report.md`, "Out of view" (the Ask answer is partly below the fold) |
| "Measuring how people use it" is not built | the long draft only (`private/CASE-STUDY-DRAFT.md`, "What was cut"); no committed record lists it, so the owner confirms it in question 4 |
| "Ask" cannot tell whether a quote supports its sentence | `docs/EVALUATION.md` ("One limit") |
| The daily limit is in the server's memory; run the live check after each deploy | `docs/LIMITS.md`; `docs/DECISIONS.md` (2026-12-09, PQ-18) |
| AI agents wrote much of the code (reviewer, Claude Code as builder, a checker) | `CLAUDE.md`, `docs/AUTOPILOT.md`, README's last line; the owner confirms in question 3 |
| No user research | the long draft's own sentence ("Priya is a persona"), `docs/PRFAQ.md`; the owner confirms in question 1 |

**The ageing numbers are gone.** The checker flagged 460, 152 and 158 as figures that go false after the next round, so the case study now says "several hundred" and "every check". **One number is the owner's to check:** the $0.0043 (the long draft's question 10): OpenRouter's activity page is not visible to me.

## The one sentence a recruiter will remember
"The AI is not allowed to count or to invent a quote, code checks every one against the customer's own words, and the author says plainly where it failed, including a click he shipped that took you away from your result."

Read as a recruiter with two minutes: the problem and the live link come in the first 150 words; the three decisions show a failure (the first test), a mistake (the click) and a lesson (asking the model nicely is not a rule); and the section "How I know it works" says at once that every figure comes from invented calls. What a recruiter may still miss is a screenshot beyond the one picture the round allows.

## Checks
- `npm run verify` and `npm run e2e`: not run. Nothing in the repository's code, tests or pages changed; the only changes are this report and the round file.
- The file is git-ignored: `git check-ignore -v private/CASE-STUDY-SITE.md` names `.gitignore` line 23 (`/private/`).

## Screenshots
None.

## Checker
**Run 1: NOT READY, 3 PARTLY, no MISSED.**
1. The long draft's honest limits were dropped without all being reported: PARTLY. The unbounded wait after "too many requests", the answers that open below the fold, "measuring how people use it", "AI judges" and "measured on a computer, not a real phone" were missing.
2. Test counts 460, 152 and 158 will go stale against "the page must not go out of date": PARTLY.
3. The third decision (pronouns) is thin: PARTLY, already disclosed in Assumptions.
Everything else (the 5 questions, six headings in order, word range, links and picture path, voice, numbers traced, all 13 rules) was DONE or KEPT. It also noted that `NEXT.md`, `PQ-21.md` and `PQ-22.md` are not part of this round's commit; they are the reviewer's files.

**Fixes (attempt 1):** the limits are back in the case study (the "not built" line, the "Improvement" line, and the "not a real phone" note on the timing); the three counts are replaced by "several hundred" and "every check"; the word count stays inside the range (847 raw, 816 as prose) after trimming other sentences. The third decision I kept: the record has no stronger third story, and it ties to the three rules code holds. I name this as a choice, not a fix.

**Run 2: NOT READY, 1 PARTLY, no MISSED.** Items 1 to 3 of run 1 were resolved (the checker accepts the third decision as disclosed). The one gap: four claims had no row in the numbers table (the wait, the below-the-fold answers, "measuring how people use it", "AI judges"; the last was already covered by the LIMITS row).

**Fix (attempt 2):** rows added for the wait and the fold (PQ-16 and PQ-21 reports) and for "measuring how people use it", whose only source is the long draft; it is flagged there for the owner. No word of the case study changed, so 847 and 816 stand. The checker's other findings were DONE or KEPT on every item and all 13 rules. I did not run a third time: the round allows two attempts, and the fix is a table row, not a change to the case study.

## Live runs
None. No network use and no AI call.

## New wording (DRAFT)
The whole of `private/CASE-STUDY-SITE.md` is new and DRAFT until the owner approves it. It is not on the site, and nothing in the repository shows it.

## Assumptions made
- The picture is the README's main picture by its path in the repository (`docs/pictures/demo-theme-light.jpg`), as the round says.
- The third decision is the pronouns, a smaller lesson than the others; I chose it over the look's change of mind because it ties to the three rules code holds, which is what a hiring manager for this product would want to see. The mistake the round asks for is the second decision (the click).
- "Approved the words a visitor sees" is written as true of the owner's own approvals so far; question 3 asks him to confirm.
- The case study keeps "Ask your customers is the first thing I would cut", from the long draft and from the PRD's cut order.

## Questions
- For the owner, one step at a time: answer the 5 questions at the top of `private/CASE-STUDY-SITE.md`, then say "approved" or what to change.

## The 4D lines
- **Measured:** AI metrics: the figures from the Day 0 third run and the live check (94% and 97%), copied from `docs/EVALUATION.md`, none new. User metrics: one click and under a second to the first quote on the live site; no user was observed.
- **Cut, and why:** the long draft's looks story, the money, the Career demo story and the AI judges, for length; no number was added that has no record.
- **Left for Deploy:** feedback: the owner's answers to questions 1 and 2 are the only user evidence there is; monitoring: none for a text; improvement: after the owner approves, the site copy is one more place that the numbers must be kept true.

## Closing lines
- **Out of scope this round:** putting the case study on the owner's site, any code, README changes, and the long draft (it stays in `private/` as it was).
- **One failure that would surprise a junior engineer:** a case study of numbers is code that no test holds. The only guard against a stale count is a person rereading it, which is why the table of sources is in the report.
- **Predicted against actual:** the round predicted 650 to 850 words; the file is 847 (816 as prose).
- **Did we solve the right problem?** Yes: the long draft could not be approved in one sitting, and this one asks 5 questions and fits on one screen of reading.
