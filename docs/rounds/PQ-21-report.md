# PQ-21 report: the live site walked like a recruiter, and three fixes

**Status:** DONE

Decide before merging:
1. **New sentence, row 30 of `docs/WORDS-TO-APPROVE.md` (DRAFT):** "Finding themes in your own calls needs an access code from the site's owner. The demo needs none." It shows at the top of the page that adds calls. Approve it or give new words.
2. **The preview picture is a photograph of today's home page** (`src/app/opengraph-image.jpg`, 79 KB, 1200 by 630, every call on it invented). It only reaches a chat once this branch is merged and deployed, and chats keep a preview they have already fetched, so a link pasted before may show no picture for a while.
3. GitHub: left to the reviewer.

## Is live the latest?
**Yes.** `npm run smoke:live` on 2026-12-09: **VERDICT: SHIP**, 158 checks, 158 passed, 0 failed. Its "same words" check compares every page of the live site, word for word, with a production build of `main` (b134a26, PQ-20 merged): all 11 pages at both sizes were the same (for example `/demo?view=quotes` 3,011 characters on both). The README's newest picture shows the in-place demo, and the live demo opens a theme beside the list and "Show in the call" opens a dialog with the line marked, which the smoke walked.

## The first minute (cold browser, nothing stored, 1280 by 800, live)
| Measured | Result |
|---|---|
| Clicks to see the product do its main job (themes ranked with the customers' own quotes) | **1** ("Try the demo"). On a phone, 2 (a theme is tapped to open its quotes), from the smoke |
| Home page: first byte | 136 ms |
| Home page: first paint | 320 ms |
| Home page: headline fully visible | about 1.0 s (it fades in over 0.9 s after a 0.2 s start; 90% by 0.7 s) |
| Click to the answer heading ("Bank feed reliability issues came up in 5 of 12 calls") | 0.26 s |
| Click to the first quote, fully in the first screen | 0.26 s |
| Smoke, live, best to worst of three | desktop 0.45 to 0.61 s, phone 0.48 to 0.56 s |

The numbers are one machine's, on this network. Reading takes a person longer.

## Parts
| Part | Done | Files changed | Note |
|---|---|---|---|
| A. Is the live site the latest | yes | none | above |
| B. The walk | yes | `scripts/launchWalk.ts` (new), `scripts/previewPicture.ts` (new) | read only; screenshots in `private/live-check/` (git ignores `private/`, so `.gitignore` needed no change) |
| C. Silent failures | yes | none | below |
| D. Fixes | yes | `src/app/metadata.ts`, `layout.tsx`, `icon.svg`, `opengraph-image.jpg`, `opengraph-image.alt.txt`, `wording.ts`, `add/Add.tsx`, `docs/WORDS-TO-APPROVE.md`, `tests/launch.test.ts`, `e2e/launch.e2e.ts` | three fixes |
| E. Checks | yes | none | below |
| F. Report and HANDOFF | yes | this file, `docs/HANDOFF.md` | |

## Findings
Walked: `/`, `/demo`, `/demo?view=quotes`, `/demo?view=brief`, `/demo?theme=…`, `/demo?panel=findings`, `?panel=calls`, `?panel=loose`, `/add`, `/privacy` and a missing address, each at 1280 by 800 and 390 by 844. Every click of the click-path audit's list was pressed on the live demo at both sizes except those that call a service: number cards (four), theme rows, Back after each, "Show in the call", "See all", plan and country chips, the three views, "Download the brief" (saved `pinquote-brief.md`), a prepared "Ask your customers" question, "This is wrong" (kept in the browser only), the theme switch, the brand and sidebar links, "Add another call", the home page's links. Not pressed, by the round's rule: "Find the themes" and "Ask" on `/add` and the live "Ask", which call an AI; no access code was typed. The browser stopped every request that was not a GET of a page or a file: 0 were stopped.

| # | Page, size | What a visitor sees | Result |
|---|---|---|---|
| 1 | every page, both | **A link pasted into a chat shows only the title: no preview picture, no site name, no card type.** The pages had a title and one description tag and nothing else (no Open Graph, no Twitter tags) | **Fixed**: tags on every page and a 1200 by 630 picture, all served (checked in the built pages and by `e2e/launch.e2e.ts`) |
| 2 | every page, both | **The tab has no icon, and `/favicon.ico` answers 404 (an HTML page) on every visit**, which the browser's network panel shows as a red line | **Fixed**: `src/app/icon.svg` (the logo), linked by the pages. `/favicon.ico` itself still answers 404: current browsers use the linked icon; an old browser or a crawler that asks for it by name still gets the 404 |
| 3 | `/add`, both | **A visitor who clicks "Add calls" (it is in the demo's menu for everyone) is offered a long form, and learns that an access code is needed only at its last field.** A recruiter without a code would type or paste a call for nothing | **Fixed**: a sentence under the first one, with a "Try the demo" link (row 30, DRAFT) |
| 4 | `/`, both | The headline, the cards and the quote fade in over about 1 s (the load sequence of the approved look); the polish check says enter motion under 200 ms | **Listed, not fixed**: the look is the owner's and the polish check says the look wins. A one-line proposal: `.rise` from 0.9 s to 0.45 s in `globals.css`, about 10 minutes with the e2e run. The recruiter sees the page 0.5 s sooner |
| 5 | `/demo` with only Canada chosen, both | The top card says "0 customers" with no theme name, and the page says "No problems or requests in these calls". It is true (the one Canadian call raised only praise) and consistent, but the empty card looks unfinished | **Listed, not fixed**: needs a decision on the words for the card (new sentence) |
| 6 | `/demo` "Ask your customers", both | After a question is chosen its answer starts at 622 of 800 px (desktop) and 688 of 844 (phone): the question and the first sentence are in view, the rest is a scroll away | **Looked at, left**: the first sentence and the first quote are visible; the audit's rule (see what the label promised) holds |
| 7 | `/add`, both | The consent checkbox is 16 by 16 px | **Left**: it sits inside its label, so the whole sentence is the target (the sweep measures the same) |
| 8 | `/privacy`, `/add`, `/demo`, both | Nothing wrong: titles, one first-level heading each, no sideways scroll, every control 40 by 40 px or more (a theme row's button is stretched over its row), a focus ring on the first 12 stops of every page, no text under 12 px | pass |

### The nine patterns of the click-path audit
Step 1, the state map, from reading `Demo.tsx`, `address.ts`, `Overview.tsx`, `Feedback.tsx` and `Ask.tsx`: the address (`?view=`, `?theme=`, `?panel=`) is set by `goTo` (a new step in the history) and closed by `leave` (Back, or taken out of the address); the filter, the opened call and the menu are component state. No action resets state it does not own: `choose` and `go` replace the address and leave the filter alone, and the walk confirmed it (a plan chosen, then the view changed, then back: the count held).

| # | Pattern | How it was checked on the live site | Result |
|---|---|---|---|
| 1 | Sequential undo | Read of every handler in `Demo.tsx` for a call that resets what the one before set; walked: theme then Back, panel then Back, view then view | none found |
| 2 | Async race | The only requests are the two `/api` calls, which were not pressed (the round forbids it). By reading: both set `running` and disable the button, so a second press cannot start | none found; not run |
| 3 | Stale closure | By reading: filter changes use the functional form of `setState`; `open()` reads the address at press time. Walked: two chips pressed in a row, the count followed both | none found |
| 4 | Missing transition | Every control of the list above was pressed and its result looked for (a dialog, an address, a download, a marked line) | none found |
| 5 | Dead path | By reading, each condition that hides a control (`empty`, `view.ungrouped.length`, `hasQuotes`) was met in the walk: the loose-findings card opened its panel, and the Canada filter showed the empty message | none found |
| 6 | Effect interference | The two effects in `Demo.tsx` that move focus and scroll were watched by Back, by a view change and by a theme press: the page did not move (scrollY 0 on a computer; on a phone Back returned to the row, 541) | none found |
| 7 | Out of view | Each result's position was measured against the viewport: panel headings, the marked line in a call, the view's heading. Two were partly below the fold: the Ask answer (finding 6) and the feedback card's count after "This is wrong" (the "Marked wrong" tag beside the finding is in view) | none that hides the result |
| 8 | Long jump | `scrollY` was read before and after every press: 0 on a computer; the phone moves only when a row is tapped, to its own panel | none |
| 9 | Looks clickable, isn't | Every element with a pointer cursor that is not inside a link, button or label, on the home page and the demo | none |

## Console and network
- **Errors and warnings on the live pages: none**, on all 10 pages at both sizes, from the start of the page to 12 key presses. The one console error is the browser's own line for the missing address I opened on purpose (`/no-such-page`, 404), which is that page doing its job.
- During the click walk at 1280: one aborted request (`/demo?_rsc=…`, `net::ERR_ABORTED`): a page change cancelled a request that was still going. It is not an error and nothing is missing from the page; noted so that nobody chases it.
- **Links:** every link found on the live site opens (6 distinct: 200 each). On GitHub the README's 13 links and its one picture all answer 200 (the picture 125,995 bytes), including `docs/qa-kit`, `docs/DEPLOY.md`, `EVALUATION.md`, `LIMITS.md`, `HOW-IT-WORKS.md`, `PRFAQ.md`, `PRD.md`, `DECISIONS.md`, `docs/rounds` and the ECC link. I read the README as GitHub shows it, with the browser, GET only. That is the one use of the network beyond the live site; the round names the README's links, so I took it as allowed.

## Silent failures (read, not run)
Files read: `src/lib/live/handler.ts`, `src/lib/ask/handler.ts`, `src/lib/live/pipeline.ts`, `src/lib/config.ts`, `src/app/add/Add.tsx`, `src/app/demo/Ask.tsx`, the two routes, and every `catch` in `src` (17 sites).
- **No error is shown as an empty result.** A failed call, a wrong answer shape or a platform timeout (an HTML page where JSON was expected) reaches the visitor as "The server could not be reached or did not answer properly. Your calls are still here. Try again." or as the server's own message, and the calls stay in the form. The server logs the kind of failure only.
- **LOW: the daily cap is kept in one server's memory** (`handler.ts`, marked `shortcut:` in the code). On Vercel every cold start or second instance starts at zero, so the cap of 20 runs can be exceeded. It is a known shortcut with the OpenRouter key's credit limit as the real ceiling; the owner's check of OpenRouter's activity page (HANDOFF) is its monitor. Not changed.
- Missing settings on production give the page "Live mode is not set up on this server." (503); the access code is compared by hash. Nothing differed live from local: the smoke's word-for-word check agrees.

## Checks
- `npm run verify`: exit 0 (tsc, lint 0 warnings, 31 test files, 453 tests, 0 skipped, build, bundle 99 files).
- `npm run e2e`: exit 0, 146 passed, 0 skipped (5.1 minutes; includes the sweep: 0 dead clicks, 0 targets under 40 px, and the 4 new tests).
- Fail before, pass after: `tests/launch.test.ts` "says up front that an access code is needed…" failed with `Add.tsx` put back to the old one and passes with the fix. The preview and icon tests fail on the old code because the metadata module, the picture and the icon did not exist.

## Screenshots
`private/live-check/` (not committed): first minute, every page at both sizes, the call and findings panels, the Canada case, the Ask answer, the home page settled, the README on GitHub. The folder also holds the JSON of each walk.

## Checker
- **First run: NOT READY**, one item PARTLY: B.2, the report did not show that the nine click-path patterns were followed (it named only controls pressed). Everything else DONE; rules 1 to 13 kept; no quiet shortcut. It re-ran `npm run verify` (exit 0, 453 tests) and the new browser tests (4 of 4).
- **Fix:** a table of the nine patterns, one line each, with how each was checked and the result, and the state map (commit 894da61).
- **Second run: READY**, 0 MISSED, 0 PARTLY. It left two things unchecked by design: the full browser suite (the report's 146 passed is mine) and the push, which comes after it. Its two small notes: an unused `cold` parameter in `scripts/launchWalk.ts` (kept, harmless), and the unit test finds the order of the note and the form by searching the source text (the browser test checks the real order).

## Live runs
None. No AI call and no paid call. Network: the live site (GET only), `npm run smoke:live`, GitHub's README page (GET only), and git.

## New wording (DRAFT)
- Row 30: "Finding themes in your own calls needs an access code from the site's owner. The demo needs none." The link beside it reuses the approved "Try the demo". The preview's description, title and picture text reuse the approved headline and name; no other new sentence. The preview picture's alt text (`src/app/opengraph-image.alt.txt`) is the approved headline again, and counts as approved; it is named here so that it can be read.

## Assumptions made
- The preview picture is a screenshot of the home page, made from the live site (identical to `main`). The plain, reversible choice: a file in the repository, replaced by running one script.
- `metadataBase` is the live address, written in `src/app/metadata.ts`. The only deployment is `main` (PQ-20), so there is one address to name.
- The README's links on GitHub were checked in the browser, as said above.

## Questions
- For the reviewer: should the home page's 1 s fade (finding 4) go? It is the look the owner approved; the polish check asks for under 200 ms.
- For the owner, one step at a time: say whether row 30 reads right, then paste the live link into a chat once this is merged and deployed, and see the preview.

## The 4D lines
- **Measured:** AI metrics: none (no AI call). User metrics: 1 click and 0.26 s from the home page to the main job on a computer, 2 clicks on a phone; 0 console errors on 10 pages at 2 sizes; 20 of 20 links and pictures open; 158 of 158 smoke checks.
- **Cut, and why:** the 1 s fade and the empty "0 customers" card (the owner's look and a new sentence); a `/favicon.ico` file and a `robots.txt` (nothing a recruiter sees); the cap in a store (an hour or more, a new service).
- **Left for Deploy:** feedback: the owner pastes the link in a chat and reports what the preview shows. Monitoring: run `npm run smoke:live` after each merge, and watch OpenRouter's activity page (the cap is per instance). Improvement: finding 4 and 5.

## Closing lines
- **Out of scope this round:** the access code and every live-mode call (never pressed), the Add page's results screen, the hand-written approval of words, `/robots.txt` and a sitemap.
- **One failure that would surprise a junior engineer:** a preview picture is cached by the chat that fetched it, so after the fix a link that was already pasted can keep showing no picture; and the picture is a photograph of the page, so it goes out of date when the home page changes.
- **Predicted against actual:** none predicted.
- **Did we solve the right problem?** Yes for the recruiter's first minute: the demo itself was clean live, so what a pasted link and the add page showed were what was left to fix.
