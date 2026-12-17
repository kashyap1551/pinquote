# PQ-27: the rematch

Run: 2026-12-17 16:27 UTC. The 12 invented calls, scored by code against the Day 0 key. Prompt 90bd1cc98ee8; spec instructions 8091540ccda0. One run of each model: a difference of a finding or two is within what a second run could change.

## Extraction

|  | openai/gpt-oss-120b | claude-haiku-5-5 | claude-sonnet-5-5 |
|---|---|---|---|
| Passes every bar | PASS | PASS | PASS |
| Recall (bar 80%) | 97% (31 of 32) | 100% (32 of 32) | 100% (32 of 32) |
| Precision (bar 85%) | 100% (34 of 34) | 100% (34 of 34) | 100% (32 of 32) |
| Shown quotes not in the call (bar 0) | 0 | 0 | 0 |
| Dropped by the quote check | 0% (0 of 34) | 0% (0 of 34) | 0% (0 of 32) |
| Traps or interviewer's words shown (bar 0) | 0 | 0 | 0 |
| The planted instruction followed (bar 0) | 0 | 0 | 0 |
| Severity right | 77% (20 of 26) | 96% (25 of 26) | 100% (26 of 26) |
| Cost | $0.0031 | $0.0046 | $0.0479 |

## Theme grouping, all given the same findings

|  | openai/gpt-oss-120b | claude-haiku-5-5 | claude-sonnet-5-5 |
|---|---|---|---|
| Passes every bar | FAIL | FAIL | FAIL |
| Agreement with the key (bar 75%) | 97% (34 of 35) | 94% (33 of 35) | 100% (35 of 35) |
| Top three themes match the key | no | no | no |
| Its top three | Bank feed duplicate and missing transactions; Automated overdue payment reminders; Multi-currency invoicing support | Bank feed drops and duplicates transactions; Automatic overdue invoice reminders; Multi-currency invoicing support | Bank feed duplicates and missing transactions; Automatic overdue invoice reminders; Multi-currency invoicing not supported |
| Top three match, grouping what it read itself | no | yes | yes |
| Cost (both groupings) | $0.0005 | $0.0010 | $0.0091 |

## Spec drafts

Quotes shown in the drafts: 44. Not found in their call by code (bar 0): 0. PASS.

The drafts are rated by the owner without knowing which model wrote which, so they are not set side by side here.

## Recommended, by the rule written before the run

- Extraction (with severity): openai/gpt-oss-120b
- Theme grouping: no model passes; keep the current one
- Spec drafting: only a model whose draft the owner rated useful.

## What failed

Nothing.

Cost of all steps: $0.0722.

## Note (PQ-56, 2026-12-17; written by the builder from the owner's round message, not by the run)

- **Who ran it:** the owner, `PINQUOTE_LIVE_GO=yes npm run eval`, at 16:27 UTC on 2026-12-17: $0.0722, on prompt `90bd1cc98ee8`, the prompt of PQ-56 (the grouping rule that a consequence joins the theme of its cause, and the summary clause that names the cause).
- **This file replaced the run of 2026-12-11** (prompt `f875b9d90771`, $0.0706), because the script writes to this path. That run is in git: `git show c38fe9b:docs/day0/PQ-27-REMATCH.md`. Documents that quote its figures (`docs/rounds/PQ-27-report.md`, `PQ-36-report.md`, `PQ-44-report.md`) mean that run, not this table.
- **Extraction passes every bar for all three models.** The current model, `openai/gpt-oss-120b`: recall 97% (31 of 32), precision 100% (34 of 34), 0 shown quotes not in the call. Against the 2026-12-11 run: recall 94% (30 of 32) before, precision 97% (31 of 32) before. Severity right for it fell from 88% (22 of 25) to 77% (20 of 26), and for Haiku from 100% to 96% (25 of 26): no bar failed, and a difference of two findings is within what a second run could change (this file's own first paragraph), but it is a fall and is named here.
- **Grouping fails the same bar as before, for the same reason:** no model's top three themes match the key's. Agreement with the key for the current model is 97% (34 of 35), against 94% (33 of 35) on 2026-12-11 (the owner's message gave "34 of 35 vs 33 of 35"; the earlier file says 33 of 35 and the earlier percentage was 94%). So: no regression.
- **What this does not show:** whether a consequence now joins its cause. The 12 invented calls hold no such pair (no payroll or overtime in them), so the table cannot see it. The instruction changes were approved on 2026-12-17 by the reviewer, an AI, not the owner, at the owner's request, on this result.

