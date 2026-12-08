# PQ-04 report: Day 0 recorded with its caveats, and a demo at `/demo` on the 12 invented calls

**Status:** DONE

## Parts
| Part | Done | Files changed | Note |
|---|---|---|---|
| A. Records | Yes | `docs/DECISIONS.md`, `docs/day0/DAY0-RESULTS.md`, `docs/rounds/PQ-04.md` | The results file is committed as the run wrote it |
| B. PRD | Yes | `docs/PRD.md` | The sentence, word for word, after the quality bars |
| C. Demo data | Yes | `src/demo/data.json`, `src/demo/load.ts`, `src/demo/view.ts`, `tests/demo.test.ts` | 35 findings and 10 theme names, as the model sent them |
| D. Demo page | Yes | `src/app/demo/`, `src/app/page.tsx`, `src/app/wording.ts`, `src/app/globals.css`, `src/demo/brief.ts`, `src/lib/day0/key.ts`, `tests/demo.test.ts` | |
| E. Look | Yes | `src/app/layout.tsx`, `src/app/globals.css` | Inter by `next/font`; screenshots below |
| F. Tests | Yes | `e2e/demo.e2e.ts`, `src/app/demo/Demo.tsx` | The fix in `Demo.tsx` is described below |
| G. Finish | Yes | this report | Branch `pq-04-demo`, not merged |

## Checks
- `npm run verify`: exit 0. tsc OK; lint 0 errors, 0 warnings; 14 test files, 187 passed, 0 skipped; build OK; bundle scan OK (57 files).
- `npm run e2e`: exit 0. 12 passed, 0 skipped (desktop and phone).
- `npm run day0 -- --dry`: prompt hash `7bdb6ab0055f`, 12 extraction calls and 1 grouping call, unchanged.
- CI on GitHub: not checked from here.
- **The build now needs the network once:** `next/font` fetches Inter from Google while building (inside `verify` and `e2e` too), unless a copy is cached. A visitor's browser gets the font from our own site. No test calls the network.

### What the demo's data holds
- Made once from `day0/raw/7bdb6ab0055f/`, which stays out of git. Each saved answer's input hash matched today's transcript and prompt.
- 35 findings, 35 quotes found by code, 0 dropped. 7 problem themes and 3 praise themes. The ranking and counts equal the table in `docs/day0/DAY0-RESULTS.md`.
- **One finding is in no theme** (F27, Nadia, a request for automatic retainer invoices): the model's grouping left it out. The page shows it under "In no theme".
- **One request has no severity** (F11, Sophie, an export pack): the page says "Not rated", and it weighs 1, as decided in PQ-00.

### Break checks, each restored afterwards
| Change | What turned red |
|---|---|
| One word of one quote changed in `src/demo/data.json` ("dollars" to "pesos") | 3 tests in `tests/demo.test.ts`; the finding was dropped |
| A request added to the filter chips | the filter test, desktop and phone ("requests after the page was loaded") |
| The brief's severity sort removed | "holds the top three with their counts, two quotes each..." |
| The brief's Markdown escaping removed | "keeps a name from a model on one line..." |

### Found on the screenshots and fixed
In the call view the title and "Close" were cut off at the top, while every test passed. The hidden "Quoted line:" words made the whole dialog scroll. A new assertion failed (the dialog had scrolled 29 pixels), and passes with the fix.

## Screenshots
`screenshots/pq-04/`, not committed, rewritten by `npm run e2e`. 12 files, named `<view>-<device>-<theme>.png`: views `top`, `theme`, `call`; devices `desktop`, `phone`; themes `light`, `dark`.

## Checker
- **First run: READY.** No item MISSED or PARTLY. Small points, fixed all the same: a heading inside a `span` in the theme list (not valid HTML), "In no theme" with no top-level heading of its own, pressed filter chips scanned in light only, and two things the report did not say (the build's font fetch; that theme names and summaries are the model's).
- **Second run: NOT READY**, on one quiet shortcut. The brief's test said the most severe quotes come first, but would have passed with the sort removed; the Markdown escaping had no test either. Both have tests now, each seen to fail without its code. It also saw the focus ring of the scrolling call cut off on three sides: fixed, and checked in the browser test.
- **Second run's checker, asked again after the fixes: READY.** It repeated both break checks on a scratch copy. One thing left open: the escaping test covers a theme name only, so taking the escaping off a quote or a customer name alone would not be caught.

## Live runs
None. No AI call was made, 0 tokens, cost $0. Prompt hash `7bdb6ab0055f` (dry run).

## New wording (DRAFT)
Numbers, names and lines below are examples; code fills them in. The page also shows the model's 10 theme names and 35 summaries (`src/demo/data.json`), which are not our wording and are visible to anyone who opens the demo; the plan names "Free", "Pro" and "Business" come from the key, and the country names from the platform.

- Home page: "Try the demo"
- Tab title: "Pinquote demo"
- Heading: "What customers raised"
- "Demo: 12 invented customer calls. An AI model found the issues; code checked every quote against its call and counted everything."
- Filters: "Filters" (read by screen readers), "Plan", "Country", "Clear filters", "Counting 12 of 12 calls.", "No findings match these filters."
- Headings: "Top three themes", "All themes", "Praise, counted apart", "In no theme"
- "Score: different customers × average severity (blocker 3, major 2, minor 1)."
- "No problems or requests in these calls."
- Counts: "1 customer", "5 customers", "1 finding", "5 findings", "Score 13", "3 blocker · 2 major · 0 minor", "1 not rated"
- Labels: "Pain", "Request", "Churn risk", "Praise", "Blocker", "Major", "Minor", "Not rated", "Line L25", "Lines L20, L22"
- Buttons and the call view: "Download the brief", "Show in the call", "Call with Arjun", "Close", "Quoted line:" (read by screen readers)
- The brief (`pinquote-brief.md`): "Pinquote brief", "Filters: none.", "Filters: Plan: Pro; Country: India, Germany.", "Top three themes", and the sentences above

## Assumptions made
- **A finding in no theme is shown** in its own closed section after praise. The round file does not name it, and hiding a checked quote would lose it without a word. Removing the section is a few lines.
- **A top-three card opens its theme** in the list below.
- **Praise themes open to their quotes** too.
- **Filters:** several chips of one kind mean "either"; plan and country together mean "both".
- **Countries are shown by name** ("India", not "IN"), from the platform's own list.
- **The brief's two quotes:** the most severe first, from two different customers when the theme has two.
- **With filters on, the brief** still carries the demo note ("12 invented customer calls") and adds "Counting 6 of 12 calls."
- **`src/lib/day0/key.ts` has two build marks.** Without them the build warned that it would carry the whole project into the server code. The page is built once, ahead of time.
- **The data file also keeps** each finding's id and each theme's ids, as the run gave them.

## Questions
- For the reviewer:
  1. The model's summaries guess pronouns: for C11, "The tax setup confused her and she now has to redo invoices each week." The demo shows summaries as the model sent them. Should a later prompt version ask for summaries without he or she?
  2. Is "In no theme" the right way to show a finding the grouping left out?
- For the owner, one step at a time:
  1. Approve or change the DRAFT wording above.
  2. Run `npm run dev`, open `http://localhost:3000/demo`, and try it.

## The 4D lines
- **Measured:** AI metrics: none new, as no call was made; run 2's are recorded in `docs/DECISIONS.md`. User metrics: none, as there are no users. Code, apart from both: 187 tests and 12 browser tests.
- **Cut, and why:** nothing from this round's list. Print-to-PDF, "This is wrong" and "Ask your customers" are in the PRD but not in this round.
- **Left for Deploy** (feedback, monitoring, improvement): the "This is wrong" button, user metrics (briefs downloaded among them), the privacy page and the feedback email link. Nothing is published yet.

## Closing lines
- **Out of scope this round:** any live AI call, adding your own calls, severity graders, deployment.
- **One failure that would surprise a junior engineer:** `tests/demo.test.ts` reads the ranking table in `docs/day0/DAY0-RESULTS.md`, and the next live `npm run day0` rewrites that file. If the new run ranks differently, the tests go red with no code change: the demo's data is still run 2's.
- **Predicted against actual** (when the round file predicted a number): hash `7bdb6ab0055f`, actual the same.
- **Did we solve the right problem?** Yes for the stated one, a product manager can now go from the top three themes to the customer's own words and line numbers; whether the order is right depends on severity, which the reviewer has named as the next round's work.
