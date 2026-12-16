# PQ-46 report: quality sweep

**Status:** DONE. No flaky test was found, so none was changed; one cause of earlier failures was removed early in the night (the port). No paid call.

## Pass bars, against what happened

1. **`npm test` 3 times in 3: met.** 652 passed each time (51 files).
2. **`npm run e2e` 3 times in 3, on its own port (3411): met.** Each run: **306 passed, 2 skipped, 0 failed** (10.3, 11.0 and 10.8 minutes); no retry is set locally. The two skipped are the two inplace tests that name a skip in their own title (Back and Forward 0 ms and 1 ms apart), as in every run since PQ-41. A fourth run on the PQ-42 code gave the same 306 and 2.
3. **Axe, every page at both sizes: met.** `e2e/axe.e2e.ts` scans 37 states in light and dark on the `desktop` and `phone` projects: 74 axe tests in each run, all passing, 0 violations of moderate weight or more. The pages of `src/app` are 4 (home, demo, add calls, privacy) plus the 404; each is among the 37 states (the demo in every view and theme, add calls in each state, upload, sample). I added no state: none was missing.
4. **README links: met.** 12 relative links name a file or folder that exists; 17 web links answered 200 (curl from this computer, no key, 2026-12-16). One match, `http://localhost:3000,`, is inside a comment of a code block and not a link.
5. `npm run verify` exit 0: 51 files, 652 tests, build and bundle scan OK (run at PQ-43; the later changes are documents and one README sentence). Run again after the report and README edits: exit 0, same counts.
6. **"One browser test fails now and then": I could not reproduce it** in 3 full runs. The cause found earlier is real but not proven to be the only one: other projects on this computer open port 3400 for their own browser tests, so a run could meet their server or find the port busy (seen several times tonight). The README now says what is known and no more.

## What I cannot tell you

- Three runs in a row is evidence, not proof: a test that fails one run in twenty would pass three runs six times in seven. If it comes back, the first thing to read is which port the failing run used.
- The scan is axe's rules only: they find some accessibility problems, not all; a person using a screen reader is not replaced by it.
- The 17 web links answered 200 at one moment; a page can still have changed its words.

## Measured

- **AI metrics:** none. **User metrics:** none.
- **Of the round:** 3 of 3 vitest, 3 of 3 e2e, 74 of 74 axe tests (each run), 29 of 29 links.

## Cut, and why

- No retry setting: it hides a flake instead of finding its cause.
- No new axe state: none was missing.

## Left for Deploy

- **Feedback:** if the README's "fails now and then" returns, note the port and the test.
- **Monitoring:** CI runs `npm run e2e` with one retry; a test that passes only on retry shows as "flaky" in its output and should be read, not ignored.
- **Improvement:** a link check in CI would catch a dead README link; not built (not asked).

## Checker, live runs, new wording

Checker: not run. Live AI runs: none. New wording on the site: none (README only).

## Closing lines

- **Out of scope:** the other documents' links; a screen-reader test.
- **One failure that would surprise a junior engineer:** a test run can fail because of someone else's program on the same computer; the failure then says nothing about the code.
- **Did we solve the right problem?** The problem is "can the owner trust a red run". Three clean runs on a port of its own say yes for now.
