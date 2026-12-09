# PQ-25 report: the owner's approvals recorded, and his answers applied to the case study

**Status:** DONE

Written for: the reviewer, who merges the branch and tells the owner where the final case study text is.

**Decide before merging:**
1. Nothing a visitor sees changes. Only the records of approval, the word list (now empty) and one test file change.
2. The case study is **not** in this branch: `private/CASE-STUDY-SITE.md` is git-ignored and stays in `private/` until the owner reads the final text.
3. GitHub: left to the reviewer.

## Parts
| Part | Done | Files changed | Note |
|---|---|---|---|
| Rows 1 to 32 approved ("2026-12-09, owner, approval sheet") | yes | `tests/fixtures/approved-words.json`, `docs/WORDS-TO-APPROVE.md`, `docs/DECISIONS.md` | the 32 sentences were appended to the approved list in row order (none was already there); the word list now holds no row; the DECISIONS line records the approval and each answer |
| README approved | yes | `docs/DECISIONS.md`, `docs/WORDS-TO-APPROVE.md` | recorded as it is on main; the DECISIONS line saying it was "still not approved" now says it was approved on 2026-12-09. The README itself has no DRAFT mark, so it is unchanged |
| Case study answers applied | yes | `private/CASE-STUDY-SITE.md` (not committed) | see "The case study" below |
| Approval sheet regenerated | yes | `private/approve.html` (not committed) | `npm run approve-sheet`: 0 sentences in 0 groups, 0 questions; the page says "No sentence is waiting for approval." |
| Tests | yes | `tests/approveSheet.test.ts` | with no row in the real list, four of the sheet's tests had nothing to show. They now read a fixed list of six invented rows; one test still builds the sheet from the real list and checks it shows exactly its rows (none now) and no approved sentence |
| Handoff | yes | `docs/HANDOFF.md` | no sentence is DRAFT; the case study waits for the owner's reading |

## The case study
Before: 847 words (without the owner-only block). **After: 810 words.** The block of five questions is removed, as the round says.

1. **Outside testers: no.** No change: "I have not tested this with product managers. The person I describe is my assumption." and the "Feedback" line of "What I would do next" stay as they are.
2. **Felt it at work: not yet.** No change to "The problem".
3. **Removed**, with nothing in its place. Before: "AI agents wrote much of the code. One planned and reviewed each round, one (Claude Code) built it, and a third checked each build against the plan. I set the direction, ran the live tests, chose the look and approved the words a visitor sees." After: nothing; "What I built" ends on the picture.
4. **"What I cut, and why".** Before, the second line: "Planned and not built: a PDF of the brief, .vtt and .srt uploads, company-size and role filters, a language check, a feedback email link, measuring how people use it, and AI judges for what code cannot check." After: that line is gone. The honest cut-from-the-start line and the "Ask your customers" line are as they were. New first line of "What I would do next": "The next version: a PDF of the brief, .vtt and .srt uploads, company-size and role filters, a language check, a feedback email link, and AI judges for what code cannot check. This is a first, basic version, and it will grow smarter and more AI-native." No "slipped" and no "no time".
5. **Real answers read, ranking gap: no to both.** The "Ask" line and the "Improvement" line are as they were.

## Checks
- `npm run verify`: exit 0; tsc OK, lint 0 errors 0 warnings, 33 files 477 tests passed, build OK, bundle OK.
- `npm run e2e`: not run, because no page of the site changed.
- `tests/words.test.ts` passes with the list empty and the 224 approved sentences.

## Screenshots
None.

## Checker
**Run 1: READY.** 0 MISSED, 0 PARTLY, no quiet shortcut; every CLAUDE.md rule KEPT. It ran `npm run verify` (exit 0, 477 tests) and compared the case study with its copy from before. Its notes, not items: (a) I also moved "AI judges for what code cannot check" into the next-version line and dropped "measuring how people use it": disclosed above, for the reviewer to confirm; (b) `NEXT.md` entries 9 to 13 are committed with the round file; (c) the one test that reads the real list is now close to vacuous, since the list is empty: it will check something again when a row is added; (d) "feedback link" appears twice, disclosed. **Run 2:** not needed.

## Live runs
None. No network use beyond `git pull`, no AI call, no package installed, no `.env*` read.

## New wording (DRAFT)
None. Every sentence of the site is now approved. The one new sentence in the case study ("The next version: ... AI-native.") is DRAFT, in `private/`, until the owner reads the final text. It uses his own framing: a first, basic version that grows smarter and more AI-native.

## Assumptions made
- The owner's "Do not replace it with anything" is read as: no sentence about how the site was built appears anywhere in the case study. The README and the repository's own docs are not touched.
- "Measuring how people use it" was on the old "not built" line and is not among the features the owner named for the next version; I left it out of the new line to keep it short. Nothing else in the case study says it. **The reviewer may want it back.**
- The "Feedback" line of "What I would do next" says "with a feedback link", and the new first line says "a feedback email link". Both are kept as written; they read as the same thing twice.
- The approved sentences were added to the end of `approved-words.json` in row order, since the file has no other ordering.
- The reviewer's untracked round files `PQ-21.md` and `PQ-22.md` are left uncommitted; `PQ-25.md` and `NEXT.md` are committed with the round.

## Questions
- For the reviewer: should the case study's "Planned" line about measuring use come back as part of the next version?
- For the owner, one step at a time: read `private/CASE-STUDY-SITE.md` as it now stands (810 words), and say whether it may go on the site.

## The 4D lines
- **Measured:** AI metrics: none this round (no live run). User metrics: none.
- **Cut, and why:** the unbuilt features are no longer shown as cuts, by the owner's choice (answer 4).
- **Left for Deploy** (feedback, monitoring, improvement): the case study's own "What I would do next" still names feedback from product managers, the live check after every deploy, and the ranking gap.

## Closing lines
- **Out of scope this round:** publishing the case study; the intermittent browser test; anything in the PQ-21 to PQ-24 reports' lists.
- **One failure that would surprise a junior engineer:** emptying the word list broke four tests of the approval sheet, which had read the real list for their rows; they now read invented rows.
- **Predicted against actual:** none predicted.
- **Did we solve the right problem?** Yes: the owner's approvals are on record, the code and tests agree with them, and the case study says what he chose.
