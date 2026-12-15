# PQ-39 report: the other flaky test, and the live site

**Status:** DONE. Branch `pq-39-forward` from `main` (after pull request 28), pushed. Nothing merged, no pull request opened. No paid call; the access code was never typed or seen.

## 1. The Back/Forward test: the app was at fault

**Cause:** a real bug in the app's theme dialog (`src/app/demo/Drawer.tsx`), not in the test.

1. Back closes the dialog: the page calls `dialog.close()`.
2. The browser announces that with a `close` event, **as a task of its own, after `close()` has returned**.
3. If Forward has already opened the dialog again (`showModal()`) when that event arrives, the handler `onClose={() => { if (open) ask(); }}` sees `open` as true (it is read when the event runs, not when the dialog closed) and takes the old close for the visitor closing the new one. `ask()` calls `history.back()`.
4. So the Forward is undone, and the page stays on the default view: what the failed test's snapshot showed.

**The log** (`dialog.close()`, `showModal()`, `history.back()/forward()` and `popstate` all logged with times, on a phone, Forward fired 0 ms after the page saw Back):

```
751ms /                      popstate                       (Back)
754ms /                      dialog.close() called
757ms /                      history.forward() called
759ms ?theme=...             dialog.showModal() called      (Forward reopens it)
769ms ?theme=...             dialog close event, dialog.open=true      <- the OLD close, arriving late
770ms ?theme=...             history.back() called from onClose        <- the page undoes the Forward
771ms /                      popstate
```

With Forward 0 or 1 ms after Back it was lost in 2 of 5 runs at each gap; at 5 ms and more, 0.

**The fix** (one condition): the handler now asks only when the dialog is shut at the moment the event arrives: `if (open && !event.currentTarget.open) ask()`. A close that belongs to an earlier `close()` finds the dialog open again, and is ignored. A close by the visitor (the dialog's own button, Escape through its cancel handling) finds it shut, and still asks.

**A new test** (`e2e/inplace.e2e.ts`, phone only; two gaps, 0 ms and 1 ms): it counts the page's own calls to `history.back()`, does Back and a Forward `gap` ms later, waits for the one close event, and expects 0 calls by the page, the theme in the address and the dialog open. **Red first:** 2 failures in 20 runs ("the page went Back by itself": expected 0, got 1). **Green after the fix:** 80 of 80.

**Proof asked for:** the whole of `inplace.e2e.ts` on the phone size, `--repeat-each=40`, with ten busy processes running beside it for the whole run (29 minutes): **360 passed, 0 failed** (it holds the original Back/Forward test, the PQ-38 test and the two new ones).

**What I cannot show, and say plainly:** I never reproduced the *original* test's failure myself. Before the fix I ran a copy of its phone steps about 320 times under load, with the CPU slowed 6 and 8 times, and with 30 busy processes: 0 failures. The original failed once in 40 runs. So I cannot show "failed before, passes now" for that exact test. What I did show: the same symptom (Forward lost, default view) and a mechanism that produces it, which a test of the mechanism turns red 10% of the time before the fix and 0 of 80 after. That the one failed run was this mechanism is the best explanation, not a proof.

## 2. `npm run smoke:live`: **SHIP**

After Vercel deployed `main` (pull request 28; the live page was generated after the merge and had PQ-34's markup): 176 checks, 176 passed, 0 failed, on a computer and a phone, GET requests only, no code, no AI. The sample recording plays (43.5 seconds, the same file as in the repository). "0 of 7 theme clicks moved the page" on both sizes. The live site does **not** have PQ-39's fix yet: it is on this branch.

One small thing seen and not changed: the smoke script's note still says the jump on a theme click "was not explained" (PQ-17). PQ-38 explained it. The wording is in `e2e/live.smoke.ts`; I did not edit it, since the round did not ask.

## 3. The owner's steps for the live check

In `docs/HANDOFF.md`, "Next session": ten steps, one at a time, in easy words (open Terminal; go to the folder; bring the newest code; rehearse with `--dry`; run it live with `PINQUOTE_LIVE_GO=yes`; type the code yourself, nothing shows as you type; read PASS or FAIL; read the two costs on OpenRouter's and Anthropic's pages; what to do on FAIL or on a typing slip). I checked the words it tells him to expect against what the script prints (the four PASS lines, the last line of the rehearsal, the prompt, the last line "Site check: PASS").

## Measured

- **AI metrics:** none: no AI call.
- **User metrics:** the live walk: 176 of 176, 0 of 7 theme clicks moved the page, 2 clicks and about half a second to the first quote on a phone (live).
- **Checks:** `npm run verify` exit 0 (45 files, 596 tests); the repeat runs above. The full `npm run e2e` was **not** rerun on the final branch: only `inplace.e2e.ts` changed in the browser tests, and the app change is the one condition in `Drawer.tsx`, used by four panels (the theme, the findings, the unthemed findings and the calls). The file's tests, run 40 times on the phone, open and close the theme, the findings panel and the number cards' panels; I did not check each of the four by hand.

## Cut, and why

- The full browser run on the final branch (above).
- Editing the stale note in `e2e/live.smoke.ts`.

## Left for Deploy

- **Feedback:** the owner's live check (HANDOFF) is still to be run, after PQ-39 is merged and deployed; PASS or FAIL and the two costs go to the reviewer.
- **Monitoring:** a Back/Forward that goes wrong on a real phone would show as "I pressed Forward and it went back"; there is no report channel for it besides the feedback link.
- **Improvement:** the same kind of event-after-the-fact pattern is in `Demo.tsx`'s call dialog (`showModal` on a state change); I did not check it.

## Checker, live runs, new wording

Checker: not run. Live AI runs: none. New wording on the site: none.

## Closing lines

- **Out of scope this round:** merging, the owner's live run, the smoke script's wording.
- **One failure that would surprise a junior engineer:** a `close` event does not fire when `close()` is called; it fires afterwards, so by then the dialog may have been opened again and the handler's idea of "open" is no longer the one that applied when it closed.
- **Did we solve the right problem?** A real fault was found and fixed with a log and a test that turns red and then green. Whether it is the cause of the one failure of the original test is likely, not proven.
