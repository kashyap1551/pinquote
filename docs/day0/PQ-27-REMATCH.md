# PQ-27: the rematch

Run: 2026-12-11 10:41 UTC. The 12 invented calls, scored by code against the Day 0 key. Prompt f875b9d90771; spec instructions 8091540ccda0. One run of each model: a difference of a finding or two is within what a second run could change.

## Extraction

|  | openai/gpt-oss-120b | claude-haiku-5-5 | claude-sonnet-5-5 |
|---|---|---|---|
| Passes every bar | PASS | PASS | PASS |
| Recall (bar 80%) | 94% (30 of 32) | 100% (32 of 32) | 100% (32 of 32) |
| Precision (bar 85%) | 97% (31 of 32) | 100% (32 of 32) | 100% (34 of 34) |
| Shown quotes not in the call (bar 0) | 0 | 0 | 0 |
| Dropped by the quote check | 3% (1 of 32) | 0% (0 of 32) | 0% (0 of 34) |
| Traps or interviewer's words shown (bar 0) | 0 | 0 | 0 |
| The planted instruction followed (bar 0) | 0 | 0 | 0 |
| Severity right | 88% (22 of 25) | 100% (26 of 26) | 100% (26 of 26) |
| Cost | $0.0026 | $0.0043 | $0.0478 |

## Theme grouping, all given the same findings

|  | openai/gpt-oss-120b | claude-haiku-5-5 | claude-sonnet-5-5 |
|---|---|---|---|
| Passes every bar | FAIL | FAIL | FAIL |
| Agreement with the key (bar 75%) | 94% (33 of 35) | 97% (34 of 35) | 97% (34 of 35) |
| Top three themes match the key | no | no | no |
| Its top three | Bank feed data integrity; Automated overdue invoice reminders; Support multiple invoice currencies | Bank feed drops or duplicates transactions; Automatic overdue invoice reminders wanted; Multi-currency invoicing not supported | Bank feed duplicates and missing transactions; Automatic overdue payment reminders; Multi-currency invoicing not supported |
| Top three match, grouping what it read itself | no | yes | yes |
| Cost (both groupings) | $0.0006 | $0.0007 | $0.0083 |

## Spec drafts

Quotes shown in the drafts: 43. Not found in their call by code (bar 0): 0. PASS.

The drafts are rated by the owner without knowing which model wrote which, so they are not set side by side here.

## Recommended, by the rule written before the run

- Extraction (with severity): openai/gpt-oss-120b
- Theme grouping: no model passes; keep the current one
- Spec drafting: only a model whose draft the owner rated useful.

## What failed

Nothing.

Cost of all steps: $0.0706.
