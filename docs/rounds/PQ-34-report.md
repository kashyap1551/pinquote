# PQ-34 report: every page scanned for accessibility

**Status:** DONE. Every page and state passes axe with no finding of moderate weight or more, in light and dark, on a computer's and a phone's screen. Nothing merged, no pull request.

## What was found and fixed

One rule, moderate, in two places: `landmark-unique`. The part of "Ask" and of the spec draft where answers appear was a landmark with the same name as the section around it, so a screen reader's list of landmarks showed the same name twice. It is now a plain live region: it still announces what appears (`src/app/demo/Ask.tsx`, `src/app/demo/Spec.tsx`). Nothing looks different.

No serious or critical finding.

## How it is scanned

- `e2e/axe.e2e.ts`: 37 states (home, each demo view and theme, the panels and dialogs, "Add calls" with its sample and upload panel, kept live results in each view, privacy, a page that is not there), each in light then dark, at both sizes.
- The upload's speaker check, a live run's results and a broken page are scanned in their own tests, through the shared `accessible()`, which now fails on moderate findings too.
- The list of states moved from the dead-click sweep to `e2e/states.ts`, so both use one list.

Findings of minor weight are not counted, as the round asked for serious and moderate.

## Checks

- `npm run verify`: exit 0; 579 tests in 44 files.
- `npm run e2e`: exit 0; 256 passed.
- **One mistake to know of:** the code commit of this round was committed and pushed before its `npm run verify` had passed. The command hid the exit code. That run failed one test on a time limit (`tests/bars.test.ts`, over 120 s) while other projects' browser tests had the machine at a load of 25; the run above, on the same code, passed.

## Not covered

axe finds only part of what matters: no one tried a screen reader, the keyboard by hand, zoom or Safari. The live site has this fix only after the merge.

## Checker, live runs, screenshots, new wording

Checker: not run. Live AI runs: none. Screenshots: none new. New wording: none.

## Questions

None.

## The 4D lines

- **Measured:** code checks: above. AI metrics: none. User metrics: none.
- **Cut, and why:** nothing.
- **Left for Deploy:** *feedback:* none. *Monitoring:* the scan runs with the browser tests. *Improvement:* a pass with a real screen reader.

## Closing lines

- **Out of scope this round:** minor findings, the look of any page.
- **One failure that would surprise a junior engineer:** `command | tail && git commit` commits when the command failed, because the pipe's exit code is `tail`'s.
- **Did we solve the right problem?** For what a scan can see, yes. Whether the pages are pleasant with a screen reader is not known.
