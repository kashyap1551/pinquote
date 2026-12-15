# PQ-38 report: the test that fails 1 in 5

**Status:** DONE for the test the round names. One different, rarer flake in the same file was seen once and is **not** fixed (below). Nothing merged, no pull request. Branch `pq-37-merge-ready`.

## The cause

The failing line was `expect(await scrollY(page)).toBe(before)` in "a click on any theme shows that theme where the visitor is looking, without scrolling": theme "Accountant access and export", desktop, expected 436, got 810.

**It was not the app scrolling. It was Playwright scrolling a second time, because the app's hover animation made the target move.**

1. `.k-card` lifts 2 px under a mouse and settles back over 0.25 s (`src/app/globals.css`, only when reduced motion is not asked for).
2. The test scrolls the "Accountant" row into view (the page goes to y=436). The pointer stays where the last click left it, so a different card is now under it, and the list card (`#themes`) eases back from `translateY(-2px)` to 0. The row creeps 826 → 828 px over about 250 ms (logged frame by frame).
3. Playwright's click waits for the row to be "stable". On a busy machine its frame checks fall inside that quarter second: the trace of a failed run says `element is not stable` three times.
4. A retried click scrolls the row into view again with a different alignment each time. The page goes from 436 to 810 (or to 48 or 438, in other runs) *before the click is made*. The test then read that as "the page moved".

**What I logged** (a temporary test, `zz-debug38.e2e.ts`, the same walk with every `scrollTo`, `scrollBy`, `scrollIntoView` and `focus` call, every scroll event, the row's position on every frame, and the card's transform): in every failing run the app made **no** scroll call after the click's focus (which does not scroll: the heading is already in view); the only scroll events were Playwright's. The log of one failing run shows `y=436 ... card=matrix(1, 0, 0, 1, 0, -2)` easing to `-0.005` and `none` over about 250 ms, then the jump to 810. The debug test is not kept in the repository.

**How often:** it failed 3 of 20, 8 of 40, 8 of 30, 5 of 40 and 6 of 40 runs with ten busy processes running beside it (without the load it is rarer: 1 failure in about 84 runs of the original test, and none in my first 20 runs of the logging copy, which waited 300 ms before reading the position). With reduced motion asked for and the same load: **0 of 40**.

## The fix: in the test, not in the app

`e2e/inplace.e2e.ts`, the first test only: `await page.emulateMedia({ reducedMotion: "reduce" })`, with a comment giving the cause.

**Why the test and not the app:** the app did nothing wrong that a visitor could feel: it makes no scroll call, and the 2 px lift is the approved design, which the stylesheet already turns off for visitors who ask for less motion. The "movement" was the test tool's own retry. Removing the lift from cards would change what the owner approved to quiet a test tool. **Why this is not a retry or a longer wait:** nothing is retried or waited for; the cause (a target that moves under the pointer for 250 ms) is switched off in the one test that measures scrolling, by a setting the app supports.

**What it does not cover:** with motion on, the test no longer runs under the lift. The app's own scroll behaviour is the same in both (nothing scrolls), and the logs above were taken with motion on. The other tests of the suite click after scrolling and do not measure the scroll, so a retry there changes nothing they read; none has failed for this.

## Proof

| Run | Result |
|---|---|
| The test named, `--repeat-each=20`, desktop and phone, no extra load | 40 passed, 0 failed |
| The whole file `inplace.e2e.ts`, `--repeat-each=20`, desktop and phone, no extra load | **280 passed, 0 failed** |
| The whole file, `--repeat-each=20`, both sizes, **with ten busy processes beside it** (the load that made the old test fail about 1 run in 8) | 279 passed, **1 failed**, and it is a different test (below). The named test: 0 failures |
| Before the fix, the same load | the named test failed in 3 of 20, 8 of 40, 8 of 30, 5 of 40 and 6 of 40 runs |

## A second flake, not fixed

Under that heavy load, once in the 40 phone runs: "the address names the theme: Back returns to the one before, and a link opens its theme" failed after `page.goForward()`: the dialog of the second theme did not appear in 5 seconds, and the page's snapshot showed the default view. I did not find the cause. It could be a slow test step or a real fault in going Forward; I have not shown which. It did not fail in the 20 quiet runs per size, nor in the full browser runs of PQ-37 (268 passed). **I did not change anything for it.** If it matters: run that test alone with `--repeat-each=40` under load and log the address after the step.

## Measured

- **AI metrics:** none: no AI call.
- **User metrics:** none measured; the cause is in how the test tool meets a 0.25 s animation, not in what a visitor sees.
- **Checks:** `npx tsc --noEmit` and eslint clean; the repeat runs above; `npm run verify` exit 0 (see the closing line of this report).

## Cut, and why

- No change to the app or to `globals.css`: the lift is the approved design (above).
- The second flake: not asked for; named for the next round.

## Left for Deploy

- **Feedback:** the reviewer's own run of `npm run e2e` on the branch; a second occurrence of the Back/Forward flake would be a lead.
- **Monitoring:** CI retries once (`retries: 1` in `playwright.config.ts`), which would hide either flake; a run that passes only on retry is worth a look.
- **Improvement:** if cards ever hold the main click targets of a page, a lift under the pointer moves the target while it is pressed; a design question for the owner, not a bug found here.

## Checker, live runs, new wording

Checker: not run. Live AI runs: none. New wording on the site: none.

## Closing lines

- **Out of scope this round:** the second flake; the lift's design.
- **One failure that would surprise a junior engineer:** "the page moved" was measured correctly and still not the app's doing: the test tool retried the click and scrolled the page itself.
- **Did we solve the right problem?** For the failure named: yes, shown by logs and by 0 failures in 40 runs under the load that failed it 1 in 8, and 0 in 280 quiet runs. Not for the whole file under extreme load: one other test failed once.
