# PQ-05b report: stopped after the records, because set B's key breaks the key's two-line limit

**Status:** STOPPED. Three planted findings in `fixtures/day0/set-b/key-b.json` name three lines. The key's schema allows two (`src/lib/day0/key.ts:21`, from PQ-00's "on one or two lines"). The round file says: do not edit the files; if one breaks a rule of the format, stop and say so.

## What the reviewer decides
| Call | Theme | Lines in the key |
|---|---|---|
| C13 | T11, own logins | L12, L14, L16 |
| C14 | T13, broken names | L12, L14, L16 |
| C15 | T12, card payments | L14, L16, L18 |

1. **The line limit.** Recommended: let the schema allow three lines. The key then stays as it was written before any run. Trimming each finding to two lines instead would narrow what counts as found: a model's finding on the dropped line alone would count as not in the key.
2. **The token cap, which would stop the next attempt.** With set B the planned worst case is 94,019 tokens (72,905 for today's run, 21,114 more), over `TOKEN_CAP` of 90,000, and the test of the plan would turn red. Recommended: 110,000, which leaves about the same room as now. It stays under the free plan's 200,000 tokens a day; run 2 used 29,158 in all. I will not raise a cap without a yes.

Everything else holds for all four calls: the input gate, the invented note, the two speakers, L1 on the third line, planted lines and traps on the customer's lines, the suggestion on the interviewer's, no line used twice, no email or phone number. The counts are as the round says (9 findings, 8 with a severity, 7 themes, 1 suggestion, 3 traps), and no line of three words or more stands in a prompt. The calls have 39 to 47 lines, shorter than the first twelve (60 to 120, and 55 to 65 for C9 to C12). I read that as a writing brief and not a rule of the format.

## Parts
| Part | Done | Files changed | Note |
|---|---|---|---|
| A. Records | Yes | `docs/DECISIONS.md`, `docs/rounds/PQ-05b.md`, `fixtures/day0/set-b/` | Four dated lines; set B committed unedited |
| B. What to build | No | none | Stopped. The tie rule of answer 3 is already in the code from PQ-05; severity without praise is not built |
| C. Set B's bars | No | none | Stopped |
| D. Checks | No | none | The break checks need part B |
| E. Report | Partly | this report, `docs/HANDOFF.md` | No dry run of set B and no commands for the live run yet |

## Checks
- `npm run verify`: exit 0, after part A. 16 test files, 209 passed, 0 skipped; build OK; bundle scan OK (57 files).
- `npm run e2e`: not run, as no code and no page changed.
- The format check above was a throwaway script that only reads; it is not committed.

## Screenshots
None.

## Checker
Not run: the round stopped.

## Live runs
None. No AI call, 0 tokens, $0. The prompt is unchanged, hash `f875b9d90771`. On this computer `day0/raw/` holds no run of it, so set B is still keyed before any run.

## New wording (DRAFT)
None.

## Assumptions made
None.

## Questions
- For the reviewer:
  1. The two decisions above: the line limit and the token cap.
  2. Two readings I will build unless you say otherwise. A trap or the interviewer's suggestion taken as a finding fails set B's precision bar whatever the share, as a safety bar does. Set B's bars go into the head of the results through the code that writes the file, as PQ-05's did.
- For the owner, one step at a time:
  1. Do not start the live run yet. It comes after this round is finished and merged.

## The 4D lines
- **Measured:** AI metrics: none, as no call was made. User metrics: none, as there are no users.
- **Cut, and why:** nothing cut. Parts B to E wait for the reviewer.
- **Left for Deploy** (feedback, monitoring, improvement): nothing new.

## Closing lines
- **Out of scope this round:** any change to the prompt, a severity judge, the new look.
- **One failure that would surprise a junior engineer:** a key written by hand can read as correct, with every line right, and still not load, because no test reads it until the code that uses it is built.
- **Predicted against actual** (when the round file predicted a number): 16 extractions and 1 grouping call is what the plan would be; the round file did not predict that this passes the token cap.
- **Did we solve the right problem?** Not yet: set B is in the repository, but nothing scores it.
