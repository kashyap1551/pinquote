# PQ-50 report: joined quotes are shown in parts, one top menu, the shared footer

**Status:** DONE. Branch `pq-50-quotes`, from `main` after pull request #32. No pull request yet (`gh` is not installed): https://github.com/kashyap1551/pinquote/pull/new/pq-50-quotes

## For the owner, before this is merged
Every page looks different. Look at the pictures (below) and say yes or no to it. The two approved sentences were approved by an AI reviewer, not by you, and you have not seen them on the page.

## Parts
| Part | Done | Files changed | Note |
|---|---|---|---|
| 1. Quotes in parts | yes | `lib/evidence/verify.ts` (`quoteParts`), `app/QuoteText.tsx`, the home page, demo, ask answers, spec draft, "This is wrong", brief and spec files | All 15 joined demo quotes. Each comes from two separate answers, with the interviewer's question between. |
| 2. One top menu | yes | `app/Chrome.tsx`, `Shell.tsx`, `Site.tsx`, `demo/Overview.tsx`, `demo/Demo.tsx` | See "Assumptions made": Privacy moved, it was not added twice. |
| 3. Footer and access code line | yes | `app/Chrome.tsx`, `Add.tsx`, `Recording.tsx`, `Ask.tsx`, `Spec.tsx`, `wording.ts` | Four code fields. |

## Pass bars
| Bar | Result | Evidence |
|---|---|---|
| B1 joined quotes in parts everywhere | met | `tests/quoteParts.test.ts`, `home.test.ts`, `demo.test.ts`, `spec.test.ts`, `e2e/quoteparts.e2e.ts`, ask and spec browser tests |
| B2 each part found in the customer's lines | met | `tests/quoteParts.test.ts` |
| B3 Arjun (L20, L22) and Lukas (L32, L34) | met | unit test; browser test on computer and phone: each button marks one line |
| B4 a whole quote stays whole, its own "…" kept | met | unit test |
| B5 one top menu, no second Privacy link | met | browser test on 5 pages; `live.e2e.ts` for live results |
| B6 footer and link | met | browser test; the case study answered 200 on 16 December 2026 |
| B7 the access code sentence under every field | met | `quoteparts.e2e.ts` (send, recording), `live.e2e.ts` (ask, spec) |
| B8 checks green, no new axe finding | met | below |
| B9 nothing paid | met | no package change, no AI call |

## Checks
- `npm run verify`: exit 0; lint 0 errors 0 warnings; 669 tests passed; build and bundle scan OK.
- `npm run e2e` (port 3411): exit 0; 324 passed, 2 skipped (an existing phone-only test on the computer size).
- After that full run, one check was added to `e2e/quoteparts.e2e.ts` (the "This is wrong" dialog shows parts). That file alone was rerun: 18 passed. No product code changed in between.
- The first full run failed 10 tests: the new mail link was 16 px high, under the site's 40 px bar. Fixed with padding.
- Not run: the live smoke test (it walks the deployed site, which does not have this yet).

## Screenshots
On this Mac, not committed: `screenshots/pq-50/before/` and `screenshots/pq-50/after/`. Home, demo theme, Quotes view, brief, Add calls, Privacy and "not found", on computer and phone; `-screen.png` is the first screen only. They show the light theme.

## Checker
- Not run. The `round-checker` agent was not available in this session, which was rooted in another folder. The guard hook did not run either, for the same reason; its rules were followed by hand. The bars above are the builder's own check.

## Live runs
None.

## New wording (DRAFT)
| Words | Where |
|---|---|
| and later in the same call: | between the parts of a quote |
| Site | the top menu's name, read by a screen reader, never shown |

Approved by the reviewer (an AI), at the owner's request, 16 December 2026: "Built by Chinmay Kashyap · Read the case study" and "The access code is on Chinmay's CV, or ask at contact@chinmaykashyap.com."

**Update (PQ-51):** the two rows above, "and later in the same call:" and "Site", were then approved by the reviewer (an AI, not the owner), at the owner's request, 16 December 2026, as written. They are no longer DRAFT.

## Assumptions made
- **Privacy is linked once on each page.** It left the demo's side menu, the row under the logo on Add calls, Privacy and the error pages (PQ-41 put it there), and the home page's footer. Two older browser tests were changed to match. To keep both, put the two entries back.
- "Show in the call" on a part marks that part's line only. In the Quotes view it is a text link under each part; a whole quote keeps its button.
- A repeated quote that the spec draft folds keeps one "Show in the call", which marks all its lines, so that a way to the call stays in view while folded.
- The home page's large card shows quote marks around each part when its quote is in parts. The demo's data does not reach this today; the test with altered data does.
- The brief and spec files a visitor downloads show parts too.

## Questions
- For the reviewer: approve or change rows 19 and 20 of `docs/WORDS-TO-APPROVE.md`; confirm the Privacy move.
- For the owner, one step at a time: look at `screenshots/pq-50/after/` and say keep or change.

## The 4D lines
- **Measured:** 15 of 15 joined demo quotes shown in parts, 0 shown with "…". No AI or user metric: no AI call and no user test.
- **Cut, and why:** nothing.
- **Left for Deploy:** merge, then open the live demo's bank-feed theme and press both "Show in the call" links on a phone.

## Closing lines
- **Out of scope this round:**
  - In a live answer, the AI's own sentence may still quote with "…" (`lib/ask/gate.ts` allows it when each piece stands, in order, in one cited quote). The demo's prepared answers have none. The quotes under the sentence do show as parts.
  - The README pictures (`docs/pictures/`) still show the old pages. `npm run pictures` retakes them.
  - On a phone, Add calls and Privacy now have the top menu, the theme switch and the app's row before the heading.
- **One failure that would surprise a junior engineer:** splitting the stored quote at "…" would cut a customer's own "…" in two. The code first looks for the whole quote in the call and splits only when it is not there.
- **Predicted against actual:** no number predicted.
- **Did we solve the right problem?** Yes for the quotes the page shows as the customer's; the AI's sentences in live answers are the one place where "…" can still appear.
