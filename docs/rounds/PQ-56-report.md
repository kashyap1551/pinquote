# PQ-56 report: real-run fixes

**Status:** items 1, 2 and 3 DONE and tested in a real browser. **Item 4 is changed and approved, but not shown to work:** it is an instruction to the AI; the owner's eval (16:27 UTC, $0.0722) found no regression, and the calls it uses hold no consequence of another theme, so it cannot show that a consequence now joins its cause. Free, no paid call, no AI call. Branch `pq-56-real-run-fixes`, from `pq-55-code-wording`; no pull request opened.

## 1. The "Still needed" line names the real problem

`src/app/add/Add.tsx` now builds the line from what is wrong with each call. A call the gate refused for being under 10 turns is named "Call 3 is too short: at least 10 turns." (`LIVE.tooShort`, `src/app/wording.ts`; `MIN_TURNS` is the code's own number, so the sentence cannot drift from the rule). Another refusal (too few speakers, too long) is named with its own message after the call's number, for example "Call 3: This does not look like a conversation...". "A customer name and a transcript for each call" is said only when a name or a transcript is actually missing, or two calls share a name. So the line can read: "Still needed before you can send: the tick in the box above. Call 3 is too short: at least 10 turns." To tell the reasons apart, a refused call now carries the gate's reason (`src/live/model.ts`).

## 2. "Start new calls"

A button beside "Delete everything" over your results opens an empty form (address `/add?add=new`; "Add calls" in the menu still opens the kept calls plus one). "Back to your results" is there. **The old results stay in the browser until a new run succeeds**: a refused or failed run leaves them and their marks untouched (tested). When it succeeds, the new results take their place, and the old results' marks ("This is wrong") and revenue table go with them, because their finding ids would otherwise point at other findings. Only the visitor's own results' marks and table go (`deleteMarks("live")`, `resetTyped("live")`); the demo's stay. If the browser refuses that removal it is not reported (a `shortcut:` comment in the code says so).

## 3. The questions box uses the code entered

`src/app/demo/Ask.tsx`: when the page already holds a code (typed for the run, or for a recording), the questions box has no code box and sends that code. The box shows when there is no code (results read back from an earlier visit, or after a reload), while a code is being typed in it, and again, with the server's reason, when the server refuses the code (HTTP 401 drops the held code). **Limit, deliberate:** the code is held in the page's memory only, so a reload or a new tab loses it. Keeping it for the tab (session storage) would break the approved sentence "The access code is not saved" and the test that checks nothing of it is kept. **Not changed, same gap:** the spec drafter's code box still shows after a run; you did not ask for it.

## 4. A consequence joins its cause: not shown to work

`src/lib/ai/prompts.ts`: two changes, both approved on 2026-12-17 by the reviewer, an AI, not the owner, at the owner's request, after the eval below. (a) The grouping instruction gained: "A consequence belongs with its cause. When a finding describes the result of another problem in the list, put it in the theme of that problem and not in a theme of its own. For example, wrong totals that come from an export that fails belong with the failing export. A finding that the customer links to no other problem still gets a theme of its own." (b) The summary instruction gained: "When the customer says the point happens because of another problem, say which problem in the sentence." Why (b): the grouping step sees only a one-sentence summary of each finding, not the call, so it cannot join a consequence to its cause unless the summary says there is one. **What is not known:** whether the model now groups "Payroll calculation error – missed overtime" under the payroll export problem. No test can say; code cannot judge cause. The owner can run `PINQUOTE_LIVE_GO=yes npm run eval` (typed by the owner, small cost) to see that the bars of Day 0 still hold with the new instructions; they have not been run on them. The prompt's hash changed from `f875b9d90771` (the prompt of every result in `docs/day0/`) to `90bd1cc98ee8`; three tests pin the hash and say so.

**The eval (after the push):** the owner ran `PINQUOTE_LIVE_GO=yes npm run eval` at 16:27 UTC on 2026-12-17, $0.0722, prompt `90bd1cc98ee8`. Extraction passes every bar for all three models; the current model: recall 97% (31 of 32), precision 100% (34 of 34), 0 quotes not in the call; its severity fell from 88% to 77% (20 of 26), a difference of two findings, named in the note in the file. Grouping fails as it did, no top three matches the key; agreement for the current model 97% (34 of 35) against 94% (33 of 35). **No regression. It does not show the fix:** none of the 12 invented calls holds a consequence of another theme (no payroll or overtime), so a real run is still the only test of "Payroll calculation error – missed overtime". The results are in `docs/day0/PQ-27-REMATCH.md` with a note; **that file replaced the run of 2026-12-11** (`git show c38fe9b:docs/day0/PQ-27-REMATCH.md`), which other reports quote.

## Words

Rows 19 and 20 ("Call {n} is too short: at least 10 turns." and "Start new calls") were **approved on 2026-12-17 by the reviewer, an AI, not the owner, at the owner's request, as written** (recorded in `tests/fixtures/approved-words.json`, `docs/WORDS-TO-APPROVE.md` and `docs/DECISIONS.md`). They are no longer DRAFT. **The two instruction changes to the AI stay DRAFT until the owner's eval passes.**

## Checks

- `npm run verify`: **exit 0** (tsc OK, lint 0 and 0, 53 files and 672 tests passed, build OK, bundle 112 files OK). The first two verify runs failed on `tests/bars.test.ts`, which timed out at 120 s while other projects on this computer ran their own browser tests (load average 13 to 17); alone it takes 56 s without my changes and 60 s with them. The same test timed out once in PQ-54. I did not change it; it is slow, and its limit is close.
- New unit test (`tests/launch.test.ts`): a short call is refused with its reason; the sentence is exact.
- New browser tests (`e2e/realrun.e2e.ts`, 3 tests at both widths, 6 passed): the line names a short call, then a call with too few speakers, and says the general line when a name is missing; the questions box has no code box after a run, sends the code entered, brings the box back when the server refuses it; "Start new calls" opens an empty form, a failed run leaves the old results and mark, a successful run replaces them and clears the mark.
- Changed existing tests: `e2e/live.e2e.ts` (after a run, the questions box has no code box; it used to look for the line under it), `e2e/ask.e2e.ts` (the line under the box is checked on results read back, where the box still shows), three prompt-hash pins (`tests/prompts.test.ts`, `tests/live.test.ts`, `tests/ask.test.ts`), the sample table of the words test. After the first push, the words were approved (above) and moved to the approved record; nothing else changed.
- `npm run e2e` (the whole suite, port 3411): **350 passed, 2 skipped, 0 failed** (14.4 minutes; the 2 skips are the same two as in every run since PQ-41). That is 6 more than PQ-53's 344: the three new tests at two widths.

## Measured, cut, left for Deploy

- **Measured:** AI metrics: none new, and none for item 4 (see above). User metrics: none.
- **Cut:** no code check that a consequence joins its cause (code cannot tell cause); no change to the spec drafter's code box; no session storage for the code.
- **Left for Deploy:** a real run on calls that hold a cause and its consequence; watch whether real runs still make a theme of a consequence, and if so, add an example from that run to the grouping instruction.

## Checker, live runs, new wording

Checker: not run. Live AI runs: none. New wording: rows 19 and 20, approved as written on 2026-12-17; the two prompt changes, approved.

## Closing lines

- **Out of scope:** the spec drafter's code box; `tests/bars.test.ts`'s 120 s limit.
- **One failure that would surprise a junior engineer:** the first version of the questions box hid its code box as soon as the first letter of the code was typed in it, because "no code held" stopped being true; the box has to stay while it is being typed in.
- **Did we solve the right problem?** Items 1 to 3 yes. Item 4 only half: the instruction is in, whether it works is unknown until a real run.
