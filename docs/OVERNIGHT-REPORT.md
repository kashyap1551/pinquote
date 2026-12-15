# Overnight report, 2026-12-15

Written for: Chinmay, reading it in the morning. The overnight run of PQ-33 to PQ-36, and PQ-37 after it (see "PQ-37" below: its first step was blocked). **All four rounds are done. Nothing is merged, and no pull request is open.** Each round is on its own branch from `main` (at `e4d425f`, the merge of pull request 27), pushed to GitHub.

## At a glance

| Round | Branch | Last commit | Verify | Browser tests | Done |
|---|---|---|---|---|---|
| PQ-33 Live check | `pq-33-live-check` | `8571118` | 579 tests, exit 0 | 182 passed | yes |
| PQ-34 Every page checked | `pq-34-every-page` | `36da87b` | 579 tests, exit 0 | 256 passed | yes |
| PQ-35 How it works, drawn | `pq-35-diagram` | `18abd1f` | 579 tests, exit 0 | 182 passed (run before the last change, which is in the README only) | yes |
| PQ-36 Case study | `pq-36-case-study` | `e53d293` | 579 tests, exit 0 | 182 passed | yes |

To open a pull request: https://github.com/kashyap1551/pinquote/pull/new/ followed by the branch name. `gh` is not installed on this Mac.

## Each round

### PQ-33: the live site passed

`npm run smoke:live` on https://pinquote.vercel.app, after the merge: **SHIP, 176 of 176 checks**, on a computer and a phone, with no access code, no AI and nothing but GET requests. It covered the demo, Revenue, Spec, Add calls and the sample recording. The recording plays (43.5 seconds), and the file served is byte for byte the Kokoro one in the repository. I extended the walk to cover Revenue, Spec and the sample, which it did not before.

Two small things seen and not changed: on a phone, a Revenue theme with a long name puts its yearly value on a line of its own; a Revenue or Spec view opened by its address draws the focus outline around its heading. Not covered: live mode behind the code. `docs/rounds/PQ-33-report.md`.

### PQ-34: one real finding, fixed

A new axe scan of 37 pages and states, in light and dark, on both sizes, failing on moderate findings and above. One rule failed, in two places: the live parts of "Ask" and of the spec draft were landmarks with the same name as the section around them. Fixed with no visible change. The shared accessibility helper now fails on moderate findings in every browser test. **The live site only has this fix after the merge.** `docs/rounds/PQ-34-report.md`.

### PQ-35: the diagram

A Mermaid diagram in the README under "How it works", read from the code: four AI steps (hexagons), each code check, and your own steps. I opened the branch's README on GitHub in a headless browser, in light and dark: it renders. The first version was 3,400 px tall, so I widened its labels (now 1,460 px). It says plainly that a recording's sound is sent as it is. The README is now at its 120-line limit. `docs/rounds/PQ-35-report.md`.

### PQ-36: the case study

`private/CASE-STUDY-SITE.md` rewritten for PQ-27 to PQ-32: 595 words, kept in `private/`, not committed. It has the three paid runs (US$0.0706, $0.0011 and $0.0725: **$0.14**), the ratings named as an AI reviewer's, and the mistake with the macOS voices and its fix. `docs/rounds/PQ-36-report.md`.

### PQ-37 and PQ-38 (updated after the reviewer's answer): the four branches are on one branch, and the flaky test is explained

Branch `pq-37-merge-ready`, from `main` at `e4d425f`, pushed, no pull request. The guard first refused the merge of the four branches, and I stopped. The reviewer then allowed cherry-picking their commits (it is not `main`): all 11 are on the branch, with every `docs/DECISIONS.md` line kept. One slip, named in the PQ-37 report: pq-36's commits went in before pq-35's. `npm run verify` exit 0 and the browser tests **268 passed** on that branch. **PQ-38** (`docs/rounds/PQ-38-report.md`): the intermittent `inplace.e2e.ts` failure was Playwright's own click retry scrolling the page, because the cards' 2 px hover lift left the row unstable; fixed in the test (reduced motion asked for), 280 of 280 passed over 20 runs per size. One other flake in that file, once in 40 phone runs under heavy load, is not fixed.

Done on that branch: (a) a long Revenue theme name on a phone keeps its yearly value at the right on its first line; (b) a Revenue or Spec view opened by its address no longer takes focus or draws a ring (focus now moves only after a step in the history). 12 new browser tests (`e2e/polish.e2e.ts`), pictures in `screenshots/pq-37/`. And **`npm run eval -- --site`**: your own check of the live site, one recording upload and one spec draft, at most 4 requests and US$0.20 (worst case about $0.05), with the access code typed by you at a hidden prompt. I ran only its `--dry` rehearsal. Your steps, one at a time, are in the PQ-37 report. Verify: exit 0, 596 tests. Browser tests: **no clean full run**: two runs of 194 each had one failure (193 passed). The first was a test that passes alone and overlapped my own build; the second was `inplace.e2e.ts` (desktop), the intermittent test known since PQ-17. I did not check it against `main`. Details in the PQ-37 report.

## What you have to decide

1. **Read the case study** before it goes anywhere. It replaces the whole earlier text (810 words about the first version), which is kept at `private/CASE-STUDY-SITE-before-PQ-36.md`. It is written as you: check each "I", above all that you typed the command for each paid run, that you chose Voxtral against your own rule, and "Nobody outside has used the new views".
2. **Approve or change the 24 README sentences of PQ-35** (R1 to R24, at the end of `docs/WORDS-TO-APPROVE.md`).
3. **Confirm my overnight choices** (each is a line in `docs/DECISIONS.md` on its branch):
   - PQ-33: the branches start from `origin/main`, because the guard refused a fast-forward of the local `main`.
   - PQ-34: the accessibility helper fails on moderate findings too.
   - PQ-35: the diagram shows live mode only, and leaves out "Ask your customers" and the unused recording fallback.
   - PQ-36: the case study is replaced whole, not added to.
4. **The old "say" recording may still be on GitHub.** Commits no branch holds stay reachable to someone with the full id until GitHub cleans up. To remove them sooner, ask GitHub Support to remove unreferenced commits from the repository. I did nothing about it.
5. Whether to merge the four branches, in the order below, or to open one pull request from `pq-37-merge-ready`, which now holds all four (cherry-picked).
6. Confirm the four PQ-37 lines at the top of `docs/DECISIONS.md` on `pq-37-merge-ready`.
7. After the merges, run the live-site check (PQ-37 report, "Your steps").

## Merging

The branches are independent except for one file: **all four change `docs/DECISIONS.md`** at the same place (new lines at its top). After the first is merged, the others will conflict there; keep every line. No other file is changed by more than one branch. Suggested order: PQ-34 first (it is the one that changes the site), then PQ-33, PQ-35, PQ-36.

## What went wrong, and what I did

- **A merge was refused by the guard, twice.** In PQ-37 it also refused the merge of the four branches, and later a hard reset I wanted to use to put two sets of commits in the right order; the first was solved by the reviewer allowing cherry-picking, the second is left (the order slip is named in the PQ-37 report). The first time: I tried to fast-forward the local `main`; the guard blocked it as a merge. I did not look for another way: the branches start straight from `origin/main`, and the local `main` is left behind.
- **A commit was pushed before its verify had passed (PQ-34).** The command hid verify's exit code, so one failed test (a time limit, under a load of 25 from other projects' browser tests on this Mac) did not stop the commit. It was found a minute later, verify was run again and passed, and every commit after that waited for a seen exit code. Nothing wrong was merged or published.
- **The Mac went to sleep** at about 03:15 and the work paused until 16:33. The checks that were running had finished; nothing was lost.
- **Not done on purpose:** no merge, no force-push, no deleted branch, no paid AI call, no access code, no `.env*` read, nothing installed, nothing under `.claude/` changed. The round checker was not run for any round, since none was started with "next".

## Not covered tonight

Live mode behind the access code (PQ-37 prepared an upload and a spec draft for you to run; "Ask" and a run of calls are still untried on the real site); Safari, Firefox and a real phone; anyone using a screen reader; real recordings.
