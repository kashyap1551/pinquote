# PQ-37 report: one branch to merge, then two small fixes

**Status:** DONE, after the reviewer's answer on step 1. All three steps are on `pq-37-merge-ready`, pushed. Nothing is merged into `main`, and no pull request is open.

## Step 1: the four branches are brought in by cherry-picking (done, with one slip)

The reviewer answered that cherry-picking their commits into `pq-37-merge-ready` is allowed (it is not `main`). I picked all 11 commits: pq-34 (3), pq-33 (2), pq-36 (2) and pq-35 (4). **The slip:** I took pq-36's commits before pq-35's, not in the order asked (34, 33, 35, 36). The branches change no file in common except `docs/DECISIONS.md`, so the result is the same; only the order of commits, and of the lines in that file, differs. I tried to redo it with a hard reset, the guard refused, and I did not look for another way.

`docs/DECISIONS.md`: each of the four conflicts (all at the top of the file) was resolved by keeping both sides. I checked by a script that every line each branch added is in the file now, and that no conflict marker is left.

**Checks on the result:** `npm run verify` exit 0 (45 files, 596 tests); `npm run e2e`: **268 passed, exit 0** (256 of PQ-34's branch plus this round's 12), with nothing else running.

What follows in this section was written before the reviewer's answer, and is kept as the record.

Before the answer I ran `git merge --no-ff -m "PQ-37: bring in pq-34-every-page" origin/pq-34-every-page`. The project's guard refused it: "Blocked ... merging (the reviewer merges). If it is truly needed, stop and say so in the round report: the owner or the reviewer does it." I did not try `git cherry-pick`, a rebase or any other way to the same result: it is the same action by another command, and the guard says who does it.

So `pq-37-merge-ready` is `origin/main` (`e4d425f`) plus this round's commits only. **For the reviewer or the owner**, on that branch:

1. `git merge --no-ff origin/pq-34-every-page`
2. `git merge --no-ff origin/pq-33-live-check`
3. `git merge --no-ff origin/pq-35-diagram`
4. `git merge --no-ff origin/pq-36-case-study`

All four change the top of `docs/DECISIONS.md`, and so does this branch, so each merge after the first will conflict in that file: keep every line from both sides, newest first. No other file is changed by more than one branch (this round changes `src/app/demo/Revenue.tsx`, `Demo.tsx`, `address.ts`, `scripts/eval.ts`, and adds files). Then `npm run verify`, `npm run e2e`, push.

If you would rather I do it, say that cherry-picking the four branches' commits is allowed, and I will, in that order, keeping every DECISIONS line.

## Step 2: the two things PQ-33 saw (done)

| What | Cause | Fix |
|---|---|---|
| On a phone a Revenue theme with a long name put its yearly value on a line of its own | The row was a wrapping flex, so a long name pushed the value down | The row does not wrap: the value stays at the right of the name's first line and a long name wraps beside it. `src/app/demo/Revenue.tsx` |
| A Revenue or Spec view opened by its address drew a focus ring round its heading for a mouse user | The page first draws the default view and then the one in the address; that change was mistaken for the visitor changing view and moved the focus to the heading | The focus moves to the heading only after a step in the history (a press on the menu, or Back). `src/app/demo/Demo.tsx`, `address.ts`. A side effect, and a good one: a page opened on an address no longer scrolls to the top |

**Tests:** `e2e/polish.e2e.ts`, 12 tests (light and dark, computer and phone). They failed first (the value was 151 px from the right edge at 320 px wide; the heading was focused with a ring on a direct load) and pass now. They check that each value is right-aligned and on one line at the project's width and at 320 px, that a direct address focuses nothing, that a mouse press leaves no ring, and that a keyboard press leaves a ring of 2 px or more. Each also runs the accessibility scan.

**Pictures:** in `screenshots/pq-37/` (git ignores it): `revenue-` and `-address-` pictures for `desktop` and `phone`, `light` and `dark`, for Revenue and Spec. I looked at each: the values sit at the right; no ring.

## Step 3: the owner's check of the live site (prepared, not run)

`npm run eval -- --site`. It uploads the invented sample recording (43 seconds) to https://pinquote.vercel.app as "Add calls" does, then asks for a spec draft of the demo's top theme. It checks that at least 90% of the words came back right, that at least 90% of the words went to the right speaker, and that every claim of the spec stands on a quote that was sent.

**What it holds, in code and tests (`tests/siteCheck.test.ts`, 17 tests, no network):**
- Money: at most 4 requests, and none whose worst case would take the total past **US$0.20**. Its worst case is about $0.05; the usual cost is about half a cent. A recording over 60 seconds is refused before the code is asked for.
- The code: asked for at a real terminal with nothing shown as you type; never an argument, an environment variable or a file; sent only in a header to the site's two routes; never printed, even if the site's answer holds it.
- Address: only `POST` to `/api/transcribe` and `/api/spec` of that one site.
- It refuses to run live without `PINQUOTE_LIVE_GO=yes`, or in CI, before it asks for the code.

I ran only `npm run eval -- --site --dry` (made-up answers, nothing sent, no code asked for): four PASS lines. **I did not run it live, never set `PINQUOTE_LIVE_GO`, and never saw or typed the code.**

### Your steps, one at a time

Do this after the four branches are merged and the pull request is merged, so that the code is on `main` and the site shows the new version.

1. Open Terminal.
2. Type `cd ~/Desktop/pinquote` and press Enter. Then `git switch main` and `git pull`, and press Enter after each.
3. Type `npm run eval -- --site --dry` and press Enter. This is a rehearsal: nothing is sent. You should see four lines that start with PASS, and the last line says "Nothing reached the site".
4. Now type `PINQUOTE_LIVE_GO=yes npm run eval -- --site` and press Enter. This is the real one. It first prints what it will do and the most it could cost (about 5 cents; it will never go past 20 cents).
5. It asks: "Access code (nothing shows as you type):". Type your access code yourself. Nothing appears on the screen as you type, and that is right. Press Enter. (Ctrl-C stops it.)
6. Wait about a minute. Four lines appear that start with PASS or FAIL, and the last line says "Site check: PASS" or "Site check: FAIL".
7. If it says PASS, live mode works on the real site: the recording was heard and the spec was drafted.
8. Then open OpenRouter's Activity page and Anthropic's console usage page and read what the two requests cost. Tell the reviewer the two numbers. Together they should be well under 1 cent.
9. If it says FAIL, copy the lines it printed (they never hold your code) and paste them in the chat.

## Measured

- **AI metrics:** none measured this round: no AI call was made. The check, when you run it, measures words right and speakers right against the sample's own script (bars 90% each), and claims on sent quotes.
- **User metrics:** the two fixes are measured by the browser tests above (value position in pixels; focus and ring after a load, a press and a key).
- **Checks:** `npm run verify` exit 0 (45 files, 596 tests) on the final commit of step 3. `npm run e2e` on the branch before the cherry-picks **did not pass in full, twice**; the run on the final branch (268 passed, see step 1) was clean, and `inplace.e2e.ts` is the subject of PQ-38:
  - Run 1: 193 passed, 1 failed (`problem.e2e.ts`, phone, light). My `npm run verify` rebuilt the app while this run was going, so it overlapped; the file passes alone, 8 of 8.
  - Run 2, nothing else running: 193 passed, 1 failed: `inplace.e2e.ts`, desktop, "a click on any theme shows that theme where the visitor is looking, without scrolling" ("Accountant access and export: the page moved", expected 436, got 810). This is the intermittent test `docs/HANDOFF.md` has listed since PQ-17 (about 1 run in 5, cause not found). Run alone six times over (`--repeat-each=6`, both sizes): 83 passed, 1 failed, the same test.
  - I did not check whether the same test also fails on `main` with this round's changes left out, so I cannot say for certain it is not made worse by them. The change removes a focus move on a direct address; the failing click is a theme press. The reviewer's own run of the branch will show it.
  - All 12 tests of this round (`polish.e2e.ts`) and the accessibility scans passed in both runs.

## Cut, and why

- Step 1 (the merges): blocked by the guard, above.
- Running the live check: the owner's, by rule 6 and the round.
- A line in the README about `--site`: not asked for, and `PQ-35` already brings the README to its 120-line limit; the script's own first lines and this report say how to run it.

## Left for Deploy

- **Feedback:** the owner's PASS or FAIL from the live run, and the two costs read from OpenRouter and Anthropic.
- **Monitoring:** the check says what it cost only as a worst case; the real cost is read from the two services' pages. It is not saved anywhere.
- **Improvement:** if it fails on a real recording, the first thing to look at is whether the site's transcriber answered with speakers (the check says so).

## Checker, live runs, new wording

Checker: not run (the round was not started with "next"). Live AI runs: none. New wording on the site: none. The script prints developer-facing lines in plain English, for the owner alone; none is on a page.

## Questions

- For the reviewer or owner: do step 1, or allow cherry-picking.
- For the owner: confirm the four lines at the top of `docs/DECISIONS.md` ("builder's overnight choice").

## Closing lines

- **Out of scope this round:** the merges (blocked), the live run (the owner's), Ask on the live site (the check covers one recording and one spec draft only).
- **One failure that would surprise a junior engineer:** a page that draws twice on load can look like the visitor moving: the default view, then the one in the address, moved the focus until the focus was tied to a history step instead of a changed value.
- **Did we solve the right problem?** The two small things are fixed and tested. The check can tell the owner in about a minute whether live mode works, for under 20 cents. Whether the access-code prompt feels right in his Terminal is not known until he runs it.
