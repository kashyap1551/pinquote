# PQ-65 report: the words, the documents and the search for faults

**Status:** DONE. Every new word is a DRAFT until the owner approves it.

## Parts
| Part | Done | Files | Note |
|---|---|---|---|
| 1 the home page | yes | `src/app/Site.tsx`, `src/app/wording.ts` | every number and quote on it comes from the example's data |
| 2 the documents | yes | `README.md`, `docs/HOW-IT-WORKS.md`, `docs/LIMITS.md`, `docs/EVALUATION.md`, `docs/DECISIONS.md`, `docs/HANDOFF.md`, `docs/DEPLOY.md` | |
| 3 the requirements in the 4D order | yes | `private/PRD-2.md` | waits for the owner |
| Section 12, the search for faults | yes | `e2e/faults.e2e.ts`, `e2e/states.ts` | below |

## The search for faults
| Tried, at 390 and 1280 px | Result |
|---|---|
| No file, an empty file, a photo renamed to .txt, a 5 MB text, the same file twice, 60 files and one more | each file says what is wrong with it; the rest go on |
| A description with one word, with 20,000 characters, with instructions to the AI | one word: the page says that it found no team, and asks which side is ours. 20,000 pass, 20,001 do not. Instructions: the page treats them as text. What the AI does with them was not tried, because that needs a paid run |
| A customer with a team member's name, a missing colleague, four people in a call | the page asks who the customer is when it can't be sure |
| German, French, Hindi, Arabic, emoji, accents | **fault fixed:** an Arabic quote was set from left to right |
| The internet stops after 7 of 20, a reload in the middle, Back, two tabs | the 7 are kept and only the other 13 are read |
| Nothing to report; every conversation lost | both say so in words |
| Keyboard only, names for a screen reader, 200% zoom, dark and light, reduced motion | works. A check by program, not by a person who uses a screen reader |
| Every control clicked, on every state of the new pages (`docs/qa-kit/`) | **fault fixed:** a Close button was 35 px wide. The new pages were missing from this check; now they are in it |
| The whole difference to `main`, read once as a strict reviewer | removed: one unused function and two unused phrases. The example's data now says in the file that it is invented |

## Checks
`npm run verify` and all browser tests, on the last commit. The results are in the night log. Three corrections were taken out for a moment to see that a test turns red.

## Screenshots
`docs/pictures/` (the home page, the report, the link preview) was taken again.

## Checker
NOT READY, with 13 faults. Corrected:
- **Recordings:** a failed part no longer loses the parts before it. A recording that is being checked stays when another tab finishes a report, and stops when another tab deletes everything. The browser asks before the page is closed.
- **The open try (off):** a request that sent nothing now leaves no trace. Before, one visitor could close the try for everyone at no cost.
- **Untrue sentences:** the size of recordings on the live site, the night's cost, where Claude is used, "124 quotes" (the report shows 109), "names no one", what the last AI step sees, and how the 40 unseen conversations were handled.
- **Old pictures** of the home page.

Left: the server does not log how many quotes code dropped (written down in `private/PRD-2.md`).

## Live runs
None in this round. The night's total is $0.6979 of $10.

## New wording (DRAFT)
The rows of PQ-65 in `docs/WORDS-TO-APPROVE.md`.

## Assumptions made
- The home page is for the owner of a small company. Product managers have one section with links.
- The home page shows quotes of the example, always marked as an invented company.
- The test of the home page's old demo picture was removed together with the picture.

## Questions
- For the owner: do the headline and the words of the home page say what you want to sell?

## The 4D lines
- **Measured:** AI: nothing new, the three final runs stand. Users: nothing. No owner of a company has seen this page.
- **Cut, and why:** a picture in the README, because its own limit is three.
- **Left for Deploy:** a test with real owners, the number of dropped quotes in the log, and a look at the cost of each report every week.

## Closing lines
- **Out of scope this round:** changes to the pages for product managers.
- **One failure that would surprise a junior engineer:** giving something back can open a hole. Once a try that sent nothing was free, it could be repeated without end, and one counter still went up each time.
- **Predicted against actual:** nothing was predicted.
- **Did we solve the right problem?** The page now speaks to the person who pays. Whether that person believes it is not known yet.
