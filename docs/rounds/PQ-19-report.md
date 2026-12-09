# PQ-19 report: a README that reads like a person wrote it

**Status:** DONE

Decide before merging:
1. **The README is 50 lines, under the round's "roughly 60 to 110".** I followed the order and the tone rather than pad it. Say if you want a line or two more (for example a sentence on why I built it).
2. **There is no "Case study" link**: the case study is a draft in `private/` and not public, so the round's "only if it is public" leaves it out.
3. **The README says "Chinmay Kashyap" in the footer**, as the round's footer line asks. It is the owner's name in a public file; remove it if you do not want it there.
4. The README's every new sentence is DRAFT until you approve it (below).
5. GitHub: left to the reviewer. The round's `git merge --no-edit origin/main` step was skipped: the guard blocks `git merge` (CLAUDE.md rule 4). No commit of `origin/main` is missing from this branch (`git log --no-merges HEAD..origin/main` is empty); only its three merge commits are not in this branch's history.

## Parts
| Part | Done | Files changed | Note |
|---|---|---|---|
| The long sections moved to `docs/` | yes | `docs/EVALUATION.md`, `docs/HOW-IT-WORKS.md`, `docs/LIMITS.md` (new) | text moved as it was, links made relative to `docs/`, a title and a one-line introduction added to each |
| The README in the owner's order | yes | `README.md` | below |
| The test | yes | `tests/readme.test.ts` | below |
| The round files of PQ-19 and PQ-20 and `NEXT.md` | yes | `docs/rounds/PQ-19.md`, `docs/rounds/PQ-20.md`, `docs/rounds/NEXT.md` | the reviewer's files, committed with the round as before |

## The length, and where everything went
- **Old README:** 162 lines. **New:** 50 lines (limit 120, held by a test).
- Where each part of the old README went:

| Old section | Now |
|---|---|
| The demo (with its seven pictures) | [docs/HOW-IT-WORKS.md](../HOW-IT-WORKS.md) |
| What it does (5 steps) | [docs/HOW-IT-WORKS.md](../HOW-IT-WORKS.md); the README's "How it works" says it in 5 bullets |
| How the AI is used, and checked; Day 0 test results | [docs/EVALUATION.md](../EVALUATION.md) |
| Live mode, the live check's table and its figures | [docs/EVALUATION.md](../EVALUATION.md) ("The live check"); the access-code paragraph and the steps for your own copy in [docs/HOW-IT-WORKS.md](../HOW-IT-WORKS.md) |
| Time to first value; the checks of 2026-12-09 | [docs/EVALUATION.md](../EVALUATION.md) |
| Privacy | [docs/HOW-IT-WORKS.md](../HOW-IT-WORKS.md) |
| Known limits; Not built yet | [docs/LIMITS.md](../LIMITS.md) |
| Where the thinking is | one "More:" line of the README |
| Credits (ECC) | the "Built with" line of the README (the licence credit stays in public view) |
| Run it (7 commands) | the README keeps 3, in one code block; `npm run day0 -- --dry` and `npm run pictures` are no longer listed (they stay in `package.json`) |
| The "Built with Claude Code" line (PQ-17 DRAFT) | replaced by the footer line the round gives |

The seven pictures other than the one in the README stay in `docs/pictures/` and show in `docs/HOW-IT-WORKS.md`. Nothing that was still true was dropped from the repository.

## Checks
- `npm run verify`: exit 0 (tsc, lint 0 warnings, 29 test files, 448 tests, 0 skipped, build, bundle 91 files).
- `npm run e2e`: not run: no page and no page code changed (README, docs and one unit test only). The last full run is PQ-17's, 142 of 142 on its second run.
- **The test** (`tests/readme.test.ts`, now 5 tests): every relative link and picture of the README exists; the README has exactly one picture, with alt text over 10 characters and under 300 KB; the README has at most 120 lines and links `https://pinquote.vercel.app` and `https://pinquote.vercel.app/demo` (both returned 200 in PQ-17's check; no test calls the network); the links inside the three new `docs/` files hold too.
- **Break check:** `docs/DEPLOY.md` in the README pointed at `docs/DEPLOY-GONE.md`: the test failed "line 40: docs/DEPLOY-GONE.md"; restored with `git checkout`, and it passed again.

## Screenshots
None taken. The picture is PQ-17's `docs/pictures/demo-theme-light.jpg` (126 KB), made from the local build with the invented demo data; the demo it shows has not changed since. No network was used.

## Checker
- **First run: NOT READY**, 3 items PARTLY, no MISSED, no quiet shortcut. (1) "through Groq (the tests)" could be read as the unit tests calling an AI: now "(the Day 0 test runs)". (2) The report did not list every new sentence of the three `docs/` files word for word: now it does. (3) The README is 50 lines, under "roughly 60 to 110": kept, and disclosed as decide item 1; the 120 limit holds and is tested.
- **Second run: READY**, 0 items MISSED or PARTLY; `npm run verify` exit 0 (448 tests). Open: the length, which is the owner's call, and the live-mode claim "on" (rests on PQ-17's dated check; the checker ran no network command).

## Live runs
None. No AI call, no paid call, no network use.

## New wording (DRAFT)
The README, word for word (the new sentences; the footer and the links line are the round's own wording). The `docs/` files hold the old README's text as it was, plus a title and one introduction line each:
- Title and first line: "Pinquote" / "Pinquote turns customer call transcripts into a roadmap a product manager can defend, with the customer's own words behind every line."
- Links: "Live site · Demo, no sign-up"
- Alt text: "The demo on a computer: the top themes ranked by how many customers raised them, with the customers' exact quotes for the chosen theme beside them"
- "Every call and customer shown here is invented."
- How it works: "You add up to 12 calls as text, one customer for each. Code takes out email addresses and phone numbers and shows you what will be sent." / "An AI model lists what each customer raised, with their exact words and the line they said it on." / "Code checks every quote against its call (a quote it cannot find is never shown), then counts how many different customers raised each theme and ranks the themes." / "You can filter by plan or country, open any quote in its call, ask a question that is answered only from the quotes, and download a one-page brief." / "The demo does all of this on 12 invented calls and calls no AI."
- What I'm proud of: "**The AI has to show its proof.** It reads and groups; code finds each quote in the customer's own lines and computes every count. On the first test run, quotes the model had stitched together across the interviewer were refused by the code, which is what it is there for." / "**Nothing paid runs without my say-so.** Tests never call an AI or the network. A live run needs an explicit go and prints its tokens, time and cost first; the one live check cost $0.0043 (2026-12-09)." / "**A click shows its result where you are looking.** A walk through an early demo found a click that jumped 1,600 px down the page. Now everything opens in place, and a browser test presses every control it finds: 793 of 921 on 2026-12-09, the rest skipped with a stated reason, none with no visible result."
- Built with: "Next.js, React, TypeScript and Tailwind; `openai/gpt-oss-120b` through Groq (the Day 0 test runs) and OpenRouter (live mode); hosted on Vercel; Playwright and vitest for the checks. The checks in docs/qa-kit/ are adapted from ECC (MIT licence, © 2026 Affaan Mustafa)."
- Run it locally: "Needs Node 24." and the three commands with their comments, then "Live mode on your own copy needs your own OpenRouter key and an access code, kept in `.env.local` and never committed. The steps are in docs/DEPLOY.md."
- Status and limits: "Online at the live site. Live mode is on behind an access code that I hand out; the demo needs none (checked 2026-12-09)." / "Tested on invented calls with one model. On 2026-12-08 it found 30 of 32 planted findings, and every kept quote was on its right line. Its top three themes still differ from my answer key's, and one browser test fails now and then; I have not found why. The details are in docs/EVALUATION.md." / "Not built: a PDF of the brief, .vtt and .srt uploads, filters by company size or role, a language check, a feedback link. Your results stay in your own browser. The full list is in docs/LIMITS.md."
- "More: how it works · PR/FAQ · requirements · decisions · the work, round by round"
- Footer: "Built by Chinmay Kashyap as a product portfolio project, with Claude Code as the builder."
- The three new files, every sentence that is new (the rest is the old README's text, unchanged but for its relative links):
  - `docs/EVALUATION.md`: title "How Pinquote was tested"; "The longer story behind the README's "Status and limits": how the AI is held to its rules, what the tests found, and what they do not show. Every call here is invented. The README keeps the short version."; the headings "The live check", "Time to first value" and "The checks of 2026-12-09"; and "No test calls an AI or the network."; in the moved text one pointer changed, to: "The route live mode uses has its own check, under "The live check" below." and one, to: "(see LIMITS.md)".
  - `docs/HOW-IT-WORKS.md`: title "How Pinquote works"; "The longer version of the README's "How it works": the steps, the demo, what happens to your calls, and live mode. For how it was tested, see EVALUATION.md; for what it does not do, LIMITS.md."
  - `docs/LIMITS.md`: title "Limits and what is not built"; "The full list behind the README's "Status and limits". Figures are from invented calls; see EVALUATION.md."; in the moved text one word group changed, to: "Every figure in this repository comes from invented calls, one model and two routes. It does not show how the product does on your calls."
- The README's "Built with" now says "through Groq (the Day 0 test runs)", after the checker pointed out that "(the tests)" could be read as the unit tests calling an AI.

## Every sentence checked against what is true today
- "up to 12 calls", ".txt and pasted text": `MAX_CALLS` 12 (PQ-17). "Code takes out email addresses and phone numbers and shows you what will be sent": the add-calls page, `docs/HOW-IT-WORKS.md` (the old README's step 2).
- "30 of 32 planted findings" and "every kept quote on its right line" (32 of 32): `docs/day0/DAY0-RESULTS.md`, run of 2026-12-08, as in PQ-17's check.
- "$0.0043 (2026-12-09)": `docs/day0/LIVE-CHECK-RESULTS.md` line 96.
- "793 of 921 ... none with no visible result": PQ-17's last full run (sweep), 2026-12-09.
- "1,600 px": `docs/DECISIONS.md`, the reviewer's walk.
- "Quotes the model had stitched together across the interviewer were refused" on the first run: `docs/day0/DAY0-RESULTS-run1.md` and the case study draft (five of the eight misses).
- "access code that I hand out" and "Live mode is on": PQ-17's check of the live site (a request with no code is refused with 401). "I hand out" is the owner's voice; the owner confirms or changes it.
- "one browser test fails now and then; I have not found why": PQ-17 report, "The intermittent failure".
- The models and hosts: `package.json`, `docs/DEPLOY.md`, `docs/day0/`.

## Assumptions made
1. **The picture** is the existing one from the local build, not a new one from the live site: the live site lacks PQ-16 (PQ-18's verdict), and the demo's look has not changed since the picture was taken. No network used.
2. **No case-study link**, as it is private.
3. **First person** is the owner's ("I hand out", "my say-so", "my answer key"), as the round asks; the owner approves or changes it.
4. **No CI badge**: the round allows at most one, and a badge would need an outside address no test checks.
5. **The three new files** are named for what they hold: `EVALUATION.md`, `HOW-IT-WORKS.md`, `LIMITS.md`.
6. **Words were copied into `docs/` by a command that copies line ranges** (nothing was retyped), then the titles and introductions were written with the file editor; the README and the report were written with the file editor too (CLAUDE.md rule 13).
7. **The merge step skipped**, as above.

## Questions
- For the reviewer: nothing.
- For the owner, one step at a time: read the README (about two minutes) and tell me which sentences to change; they are all DRAFT.

## The 4D lines
- **Measured:** AI metrics: none, no AI ran. User metrics: README 162 lines before, 50 after; links in the README 13 and all resolve (the live and demo addresses are held by the test); pictures in the README 1 (126 KB, with alt text).
- **Cut, and why:** the README no longer carries the test tables, the live-check table, the privacy list, the full limits, the pictures other than one and the commands for Day 0 and the pictures: the owner asked for a short page; all of it is linked from `docs/`. No new picture, no GIF (the round allows one only if short).
- **Left for Deploy** (feedback, monitoring, improvement): the owner's approval of the README's sentences; the case-study link when the case study is public; a way for a visitor to ask for an access code; the intermittent browser test.

## Closing lines
- **Out of scope this round:** product changes, the test of the live site, the case study, the intermittent theme-click test.
- **One failure that would surprise a junior engineer:** shortening a README by moving text to `docs/` breaks the links inside the moved text (`docs/day0/…` became `day0/…`); nothing would have noticed until a test read the moved files' links too.
- **Predicted against actual:** none predicted.
- **Did we solve the right problem?** Yes for a first page a hiring manager reads in a minute: it says what the product does, shows it, gives three decisions with reasons and states its limits plainly; whether it sounds like the owner is the owner's to judge.
