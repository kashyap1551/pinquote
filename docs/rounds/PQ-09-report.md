# PQ-09 report: live mode, part 1: add calls, the gate, and the pipeline behind an access code

**Status:** DONE. No AI call and no network call was made. Live mode is built, tested through a made-up provider, and switched off. GitHub's checks are recorded under "Checks".

## Decide before merging

1. **The request to OpenRouter has never met OpenRouter.** Its address, the `provider` options, the reasoning setting and the JSON mode are written from the round file and OpenRouter's documented shape, not tried. The owner's live check (a later round) is the first time it runs. One real risk: a provider with zero data retention might not take the JSON mode, and then a run fails (it never falls back to a provider without it).
2. **The daily cap is held in the server's memory** (20 runs a day by default). A restart or a second copy of the server starts at zero. The credit limit on the OpenRouter key is the real ceiling.
3. **One access code, shared.** Wrong tries are not slowed down; a code of 16 characters or more cannot be guessed that way.
4. **One call for each customer.** Two calls with one customer name are refused, because the ranking counts every call's customer once.
5. **The removal of phone numbers misses some forms** (see "Questions"). The pages say so, and the visitor sees every line before it goes.
6. **The privacy page, the consent sentence and the other new words are DRAFT** and need the owner's approval before live mode is switched on.
7. **The demo and the home page changed a little:** the demo's sidebar has "Add calls" and "Privacy", and the home page has a "Privacy" link at its foot.
8. **One approved-looking refusal sentence changed.** "Split the call into two parts and add each one" would now be wrong (point 4), so the too-long refusal says to shorten the call.

## Parts
| Part | Done | Files changed | Note |
|---|---|---|---|
| A. Records | yes | `docs/DECISIONS.md` | Two lines; committed with the round file. |
| B. Add calls | yes | `src/app/add/`, `src/app/Shell.tsx`, `src/live/`, `src/lib/transcript/`, `src/lib/live/limits.ts`, `src/app/globals.css` | Paste or upload, the gate, the preview with removals marked, the consent tick. |
| C. The server route | yes | `src/app/api/live/`, `src/lib/live/`, `src/lib/ai/openrouter.ts`, `src/lib/ai/groq.ts`, `src/lib/config.ts` | The Groq client now takes a "service", so both services share the retries, the JSON checks and the log line. |
| C4. Results | yes | `src/live/model.ts`, `src/live/store.ts`, `src/app/demo/`, `src/demo/` | The demo's own components, with "Your calls" and "Delete everything". |
| D. Privacy page | yes | `src/app/privacy/`, `src/app/wording.ts` | DRAFT. |
| E. Checks | yes | `tests/`, `e2e/` | See below. |
| F. Report and handoff | yes | this file, `docs/HANDOFF.md` | |

## What changed
- **A new page, `/add`.** Up to **12 calls**, each up to **60,000 characters**, pasted or uploaded as `.txt`. Each needs a customer name; plan and country are optional. The visitor says which speaker is the customer (the page guesses and says that it guessed).
- **Before sending,** code numbers the lines, removes email addresses and phone numbers and shows exactly those lines, with each removal marked. A refused call says why and nothing can be sent while it is on the page. Any change to the calls unticks the consent.
- **What is sent** is the lines and who the customer is in them. The customer names, plans and countries typed in stay in the browser.
- **One route, `POST /api/live`.** In this order: the switch, the settings, the access code, the limits and the input gate, the daily cap. Only then does anything go to the AI: one extraction for each call (four at a time), the quote check, one grouping. If a step fails, no further step is started; extractions already on their way (three at most) end as they would, and the answer waits for them.
- **The server redacts and checks again,** whatever the browser sent, and also removes addresses and numbers from the model's summaries before they go back to it for grouping.
- **The browser looks for every quote again** in the lines it holds, counts everything itself and says how many findings were left out.
- **Results are kept in this browser** (`localStorage`). "Delete everything" asks first. If the browser will not save, the page says so.
- **The demo's components** now take their own note and label, cope with a missing plan or country, and, when more than three plans raised the top theme, show the two largest and "Other plans" in the ring, so that its three colours stay clear. With nothing found and no filter on, they say there are no problems, not that a filter hid them.
- **The prompt is unchanged,** hash `f875b9d90771` (a test holds it).

## Settings the owner must add (by name only; none is set by this round)
| Name | What it is |
|---|---|
| `OPENROUTER_API_KEY` | Pinquote's own OpenRouter key, with a credit limit. |
| `ACCESS_CODE` | The code a visitor types. At least 16 characters. |
| `LIVE_MODE` | Live mode runs only when this is `on`. Leave it unset until the live check has passed. Removing it is the kill switch. |
| `LIVE_DAILY_CAP` | Optional. Runs a day; 20 when unset. |

`LIVE_MODE` and `LIVE_DAILY_CAP` are new. I did not open or change `.env.local.example` (CLAUDE.md rule 1), so the two names are not in it.

## Checks
- `npm run verify`: exit 0, 384 tests passed, 0 skipped; build and bundle scan OK.
- `npm run e2e`: exit 0, 48 passed, 0 skipped (desktop and phone).
- The four break checks, each seen red and then restored (all passed again afterwards; run before the checker's fixes, with 376 tests):

| Break | Tests that failed |
|---|---|
| 1. `zdr: true` dropped | 1: the OpenRouter request test |
| 2. An unverified quote let through | 5: the zero-tolerance tests and the browser model's |
| 3. The access-code check skipped | 1: the missing or wrong code |
| 4. A line of a transcript logged | 3: the "no word of a call in a log" tests |

- **The browser test of the whole way** answers the page's one request in the test itself, with the product's own handler and the made-up provider, so the server under test needs no way to be told to use a fake. A second test asks the real built route, which answers "switched off".
- GitHub's checks: `verify` and `e2e` both passed on commit 2fc3ec1 ([run](https://github.com/kashyap1551/pinquote/actions/runs/48114571940)).

## Screenshots
`screenshots/pq-09/` (not committed): adding calls, a refused call, the preview, the results and the privacy page, each on computer and phone, light and dark. In full-page pictures the fixed corner glows stop at one screen's height, as in PQ-08.

## Checker
- First run: **NOT READY**, four items partly done and one quiet shortcut. All were fixed:
  - B3: a speaker shown by an email address or a phone number became "Speaker N" with no mark and no count. It is now marked in the preview and counted.
  - D: the privacy page gave two reasons for sending a step again; the code has more. The sentence now names them.
  - E, contrast: the paler ring colours for a fourth plan and beyond were too faint. They are gone: the ring keeps three colours and says "Other plans".
  - F: "If a step fails, nothing more is sent" was too strong and untested. The server now waits for the calls already sent, the sentence is exact, and a test holds it.
  - Shortcut: a failed delete was ignored. The page now says that the browser would not delete.
  - Also from its notes: the limit of 5,000 lines is now checked in the browser with its own words, and tested; the server's room for a request went from 2,000,000 to 3,000,000 characters, so that calls within the other limits fit; the 12-call limit has a browser test; a comment that named PQ-10 is corrected.
- Second run: **NOT READY**, two new items partly done; the first run's findings were all answered, and no quiet shortcut was left. Both were fixed afterwards and **have not been seen by the checker** (the round allows two runs):
  - B3: a speaker renamed to "Speaker 3" could take the name of another speaker, and the server would then read the interviewer's lines as the customer's. No quote would have been shown (the browser checks again), but the AI would have been sent the wrong roles. The new name is now no one else's; a test for it was seen to fail on the old naming.
  - D: the page said more about the removal of numbers than the code does. The privacy page and the preview now say that code can miss some and ask the visitor to read the lines. The code's reach is unchanged (see "Questions").

## Live runs
None.

## New wording (DRAFT)

**The page for adding calls**
- Pinquote: add calls (the tab's title)
- Add your calls
- Up to 12 calls, each up to 60,000 characters, one customer for each call. Nothing is sent until you say so.
- Call 1 (and so on)
- Customer name
- Another call has this name. Use one call for each customer.
- Plan (optional)
- Country (optional)
- Transcript
- One turn on each line, such as “Sam: The export keeps failing.” WebVTT and SRT text work too.
- Which speaker is the customer?
- Only the customer's words become findings.
- Remove call 1 (and so on)
- Add another call
- Upload .txt files
- 1 file was left out: at most 12 calls. / 2 files were left out: at most 12 calls.
- A file could not be read.
- This call has over 5,000 lines. Shorten it, for example by leaving out the small talk.
- What will be sent
- Only these numbered lines are sent. The customer names, plans and countries you typed stay in this browser. Names and other details inside the lines are sent as written. Code can miss a number or an address, so read the lines before you send them.
- Removed: 1 email address and 1 phone number. (the numbers are counted)
- I am allowed to share these calls. I agree that the lines above go to this site's server and, through OpenRouter, to an AI model with zero data retention. The server keeps nothing.
- How your calls are handled (opens in a new tab)
- Access code
- Find the themes
- Reading your calls. This can take a few minutes. Keep this page open.
- The server could not be reached or did not answer properly. Your calls are still here. Try again.

**The results**
- Your calls
- Your calls: 2 calls. An AI model found the issues; code checked every quote against its call and counted everything.
- 1 finding was left out: the quote was not found in the customer's words. / 2 findings were left out: the quote was not found in the customer's words.
- Delete everything
- Delete your calls and results from this browser?
- This browser would not save the results. They stay only until you leave this page.
- The results saved in this browser could not be read.
- This browser would not delete the saved results. Clear this site's data in your browser's settings.
- Plan not given
- Other plans

**The server's refusals**
- Live mode is switched off.
- Live mode is not set up on this server.
- The access code is missing or wrong.
- These calls are outside the limits: at most 12 calls, each up to 60,000 characters and 5,000 lines.
- One of these calls cannot be read.
- Today's limit of runs is used up. Try again tomorrow.
- The AI service did not finish. Your calls are still here. Try again.

**Changed**
- This text is over 60,000 characters. Shorten it, for example by leaving out the small talk.

**Links**
- Add calls
- Privacy

**The privacy page**
- Pinquote: privacy (the tab's title)
- Privacy
- Your calls stay in this browser
  - What you paste or upload, the customer names, plans and countries you type, and your results are held in this browser, on this device. The site has no accounts and no database.
  - The access code is not saved. Your choice of light or dark is remembered in this browser.
- Emails and phone numbers are removed first
  - Before anything is sent, code in your browser removes email addresses and phone numbers, and shows you exactly what will be sent. It looks for the usual written forms and can miss some, such as a short local number, a number written with “/”, or one spelled out in words. Names and other details are sent as written. Read the lines before you send them, and remove what you do not want to share.
- What is sent, and to whom
  - When you press “Find the themes”, those lines go to this site's server, which sends them through OpenRouter to an AI model, gpt-oss-120b.
  - Each step is one request: one for each call, and one that groups what was found. A step may be sent again if the connection failed or took too long, if the service was busy or had an error, or if its answer could not be used.
  - Every request asks OpenRouter to use only providers with zero data retention that do not collect your data.
- The server keeps nothing
  - No call, result or name is saved or written to the server's logs. The logs hold only technical figures: the step, the model, the version of its instructions, token counts, the number of requests, the time taken, the cost and whether it worked.
  - The company that hosts the site keeps its usual technical records of a visit, such as its time and your network address.
- How to delete everything
  - Press “Delete everything” on your results. This removes your calls and results from this browser. Clearing this site's data in your browser does the same.
  - The demo uses invented calls and sends nothing.

**Written in earlier rounds, seen by a visitor for the first time now** (still DRAFT)
- [email removed]
- [phone removed]
- Speaker 1 (and so on)
- This does not look like a conversation: we need at least two people who each speak more than once, written as "Name: words".
- This conversation is too short: we need at least 10 turns between the speakers.
- We took "Sam" to be the customer, because they did not speak first. Check this before reading the findings.

## Assumptions made
- **One request for the whole run,** not one for each step from the browser: the cap then counts runs, and the browser never sends a finding.
- **The kill switch is `LIVE_MODE`,** and it is off unless it says `on`.
- **The cap counts runs that passed every check,** by the UTC day. A run that then fails still counts. A cap that cannot be read allows nothing.
- **Beyond the limits the round names,** a call may have at most 5,000 lines, and the server refuses a request over 3,000,000 characters.
- **The model's settings are Day 0's** (temperature, low reasoning, the same longest answers), in OpenRouter's spelling.
- **The access code is held only while the page is open.**
- **The upload button takes `.txt` files;** each file becomes a call of its own, filling empty calls first.

## Questions
- For the reviewer: should the removal of phone numbers be widened before real calls are taken? It misses numbers of fewer than 8 digits with no "+" (such as "555 0142") and numbers split by "/" (such as "030/7946095"). Widening it risks removing amounts and dates, so it needs its own measured step.
- For the owner, one step at a time:
  1. Read the words under "New wording", the earlier ones included, and say which to change.

## The 4D lines
- **Measured:** AI metrics: none, because no AI call was made; Day 0's numbers were measured on Groq and do not yet speak for this route. User metrics: none, because nothing is online. What was checked is code: 384 tests and 48 browser tests.
- **Cut, and why:** no progress bar for each call (one answer at the end, to keep one request); no retry of only the failed step (a failed run is sent whole again, and counts); no stored cap (no database in this project); no sending of only the calls that pass the gate (the visitor removes or mends a refused one, so that nothing is left out unseen).
- **Left for Deploy** (feedback, monitoring, improvement): the owner's live check on the invented calls through OpenRouter, compared with Day 0's bars; the OpenRouter key with its credit limit; the access code; then `LIVE_MODE`. Monitoring is the server's one log line for each request; there is no alert on it yet. "This is wrong" is PQ-10.

## Closing lines
- **Out of scope this round:** any real AI call, "Ask your customers", "This is wrong", going online, any setting in Vercel or OpenRouter.
- **One failure that would surprise a junior engineer:** on a Mac, `src/app/Page.tsx` and `src/app/page.tsx` are the same file. Writing the new shared layout replaced the home page without a word. It was restored from git at once and the layout is `Shell.tsx`.
- **Predicted against actual** (when the round file predicted a number): no number was predicted.
- **Did we solve the right problem?** For what can be shown without a live call, yes: a visitor goes from pasted calls to ranked themes with every rule held by code; whether the answers are as good through OpenRouter as in Day 0 is still unmeasured.
