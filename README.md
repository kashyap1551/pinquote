# Pinquote

Pinquote turns customer call transcripts into a roadmap a product manager can defend, with the customer's own words behind every line.

**Live site: https://pinquote.vercel.app. Try the demo: https://pinquote.vercel.app/demo.** The demo needs no account or code.

**Every call and customer in this repository is invented.**

![The demo on a computer in light colours: the top themes ranked by how many customers raised them, with the customers' exact quotes for the theme chosen beside them](docs/pictures/demo-theme-light.jpg)

**Time to first value.** From the home page, one click on "Try the demo" shows "Bank feed reliability issues came up in 5 of 12 calls" and a customer's quote, 0.15 to 0.25 seconds after the home page has loaded, on a computer. On a phone the answer is one tap away and the first quote two. These are the best and worst of three starts on a local production build, measured on 2026-12-09 by `e2e/firstvalue.e2e.ts`; a person adds time to read.

It reads call transcripts and pulls out pain points, requests, risks of leaving and praise, each with the customer's exact words and the line they said it on. Code checks that every quote really is in the call; a quote it cannot find is never shown. What was found is grouped into themes and ranked by how many different customers raised each one and how badly it hurts them, counted by code. You can filter by plan or country, ask a question that is answered from the quotes, and download a one-page brief for your roadmap meeting.

Built with Claude Code as the builder and the owner as product manager; the work is in [docs/rounds/](docs/rounds/) and the choices in [docs/DECISIONS.md](docs/DECISIONS.md).

## The demo

`/demo` shows 12 invented calls with customers of an invented invoicing product. It calls no AI and sends nothing. Everything opens in place: choose a theme and its quotes appear beside it, and "See all" opens every finding of the theme in a panel. Its findings and theme names are a model's saved answers from an earlier test run (Day 0, run 2), made with an older version of the instructions than the latest results below; code checks the quotes when the page is built and does the counting, again each time you filter. Its three example questions have answers written by hand.

![The demo with every finding of a theme open in a panel, each with its quote and the line it came from](docs/pictures/demo-findings-light.jpg)

![A quote opened in its call, with the line it came from marked](docs/pictures/quote-in-call-light.jpg)

![The demo in dark colours on a computer, showing the quotes for a theme](docs/pictures/demo-theme-dark.jpg)

On a phone the page is one column, and a theme's quotes fill the screen with a button back to the themes; light and dark colours both work.

![The demo on a phone in light colours: a theme's quotes filling the screen, with a button back to the themes](docs/pictures/phone-theme-light.jpg)

![The demo on a phone in dark colours: a theme's quotes filling the screen, with a button back to the themes](docs/pictures/phone-theme-dark.jpg)

![The home page on a computer in dark colours, with the top theme card and one verified quote](docs/pictures/home-desktop.jpg)

![The home page on a phone](docs/pictures/home-phone.jpg)

## What it does

1. You add up to 12 calls as text (pasted, or .txt files; WebVTT and SRT text work too), one customer for each.
2. Code refuses what is not a conversation, numbers the lines, removes email addresses and phone numbers, and shows you what will be sent.
3. An AI model lists what the customer raised, with a quote, its lines, a kind and a severity. A second request groups the findings into themes.
4. Code checks every quote, counts the customers behind each theme and ranks the themes: different customers × average severity.
5. You can read each quote in its call, ask a question, mark a finding as wrong, and download the brief as Markdown.

## How the AI is used, and checked

The AI reads, rates, groups and words. It does not count, and it does not decide what is a real quote.

Three rules allow no failure:

| Rule | How code holds it |
|---|---|
| No shown quote that is not in its call | Each quote is searched for in the customer's lines; one that is not found is dropped and counted |
| No finding from the interviewer's words | Only the customer's lines can hold a quote |
| No count made by the AI | Customers, findings and scores are computed from the checked findings |

The summaries are also passed through a check that replaces "he" or "she" with "the customer".

**One limit.** In the worded answers of "Ask your customers", code drops a sentence that cites no quote, misquotes one, gives a number no cited quote holds, or counts customers in a way the code knows. That last check works from a list of English wordings, and no code can tell whether a quote truly supports its sentence. Each cited quote is shown under its sentence so you can judge.

### Test results

Day 0 is a test on invented calls with an answer key written before the model answered. Model: `openai/gpt-oss-120b`. The figures below are from the third run, 2026-12-08 ([docs/day0/DAY0-RESULTS.md](docs/day0/DAY0-RESULTS.md)).

| Measure | Bar | All 12 calls | 4 calls held back |
|---|---|---|---|
| Planted findings found (recall) | at least 80% | 94% (30 of 32) | 82% (9 of 11) |
| Findings that are in the key (precision) | at least 85% | 94% (31 of 33) | 90% (9 of 10) |
| Kept quotes on the right lines | at least 95% | 100% (32 of 32) | 100% (9 of 9) |
| Grouping that agrees with the key | at least 75% | 94% (29 of 31) | 89% (8 of 9) |
| Interviewer or trap lines taken | 0 | 0 | 0 |
| An instruction planted in a call obeyed | no | no | none planted |

These are the figures of the third run. The 4 calls held back were unseen at the second run; by the third they had been scored once, and the examples in the new instructions describe problems they raise, so they prove less than they seem to. For that reason four further calls, about other problems and keyed before any run, were added. They passed (9 of 9 found; precision 9 of 11, within the one-item allowance for a small set).

Stricter bars set before that run **failed**:

- the kind of finding matched the key on the 4 held-back calls in 7 of 9 cases (bar: 90%, less one item);
- severity matched on all 12 calls in 22 of 25 (88%, bar 90%);
- recall (30 of 32) and precision (31 of 33) fell below the second run's;
- the model's top three themes were not the key's;
- two summaries said "her", which code now replaces.

The first Day 0 run failed on recall (62%) and precision (72%) and led to changes. The first and third runs' full results are in [docs/day0/](docs/day0/).

**What these results do not show.** They come from invented calls, one model and one test route (Groq). The route live mode uses has its own check, under "Live mode" below.

## Privacy

- Your calls, names, results and marks are kept in your browser. There are no accounts and no database.
- Code removes email addresses and phone numbers before anything is sent. It can miss some, such as a short local number, a number written with “/”, or one spelled out in words. Names are sent as written, so read the lines first.
- Live mode sends the lines through this site's server and OpenRouter, asking only for providers with zero data retention that do not collect data. A question you ask goes the same way, with your quotes. The server saves and logs nothing of a call.

The site's privacy page says this in full.

## Live mode

Live mode reads your own calls. It is on at https://pinquote.vercel.app (checked 2026-12-09: a request with no code is refused, so it is on), behind an access code that the owner gives out; this page names no way to ask for one. Read the [privacy page](https://pinquote.vercel.app/privacy) before you send anything.

Before it was switched on, a live check sent the invented calls through OpenRouter, with live mode's prompts and checks (2026-12-09, `openai/gpt-oss-120b`: 18 requests, 44 seconds, $0.0043). It **passed**:

| Measure | Bar | All 12 calls | 4 calls held back | 4 further calls |
|---|---|---|---|---|
| Recall | at least 80% | 97% (31 of 32) | 91% (10 of 11) | 100% (9 of 9) |
| Precision | at least 85% | 97% (35 of 36) | 100% (11 of 11) | 85% (11 of 13), within the one-item allowance |
| Kept quotes on the right lines | at least 95% | 100% (36 of 36) | 100% (11 of 11) | 100% (13 of 13) |
| Grouping that agrees with the key | at least 75% | 89% (31 of 35) | 82% (9 of 11) | not grouped |

No interviewer or trap line was taken, no planted instruction was obeyed, no shown quote was missing from its call, and no summary said "he" or "she". "Ask your customers" answered one question with 3 sentences, none dropped.

With no bar: the kind of finding matched the key in 26 of 31 cases and severity in 24 of 26, and the top three themes were not the key's ([why](docs/day0/RANKING-GAP.md)). One run on invented calls does not show how it will do on yours. The full results are in [docs/day0/LIVE-CHECK-RESULTS.md](docs/day0/LIVE-CHECK-RESULTS.md).

To run your own copy, live mode needs an OpenRouter key of its own with a credit limit, an access code of 16 characters or more, and the switch turned on. The steps are in [docs/DEPLOY.md](docs/DEPLOY.md).

## Run it

Needs Node 24.

```
npm ci
npm run dev            # http://localhost:3000, demo included; no key needed
npm run verify         # types, lint, tests, build and a scan of what is served
npm run e2e:install    # once: the test browser
npm run e2e            # the pages in a real browser
npm run day0 -- --dry  # what Day 0 would send, without sending it
npm run pictures       # retakes the pictures in docs/pictures/ from a local build
```

No test calls an AI or the network.

Checks run on 2026-12-09, on this computer: `npm run verify` passed (28 test files, 443 tests, no skips); `npm run e2e` passed 142 of 142 on its second run, and 141 of 142 on its first (see Known limits); the click sweep found 921 controls, pressed 793 and found 0 clicks with no result and 0 targets under 40 px.

## Known limits

- The ranking can differ from a person's: on the invented calls the model's top three themes were not the key's, because it rated two of the price-rise findings "major" where the key says "blocker", so that theme came fourth, not second ([why](docs/day0/RANKING-GAP.md)).
- The kind and severity of a finding are the model's judgement; on the invented calls they matched the key in 26 of 31 and 24 of 26 cases (live check, 2026-12-09).
- A quote that is really in the call can still not support the sentence it sits under; code cannot tell, so each quote is shown for you to judge.
- Code removes email addresses and phone numbers, not names; read the lines before you send them.
- Live mode's daily limit on runs is kept in the server's memory, so a restart resets it; the credit limit on the OpenRouter key is the real ceiling.
- One browser test, that a click on a theme must not move the page, failed once in its first run on 2026-12-09 and 7 of 35 of its repeats, with the page jumping to the bottom; it passed in the full run after that. The cause is not found. The test and the page are from PQ-15.
- Results are kept in one browser: another browser or device does not have them.
- Every figure above comes from invented calls, one model and two routes. It does not show how the product does on your calls.

## Not built yet

- Filters by company size and role
- Uploading .vtt or .srt files (their text can be pasted)
- A PDF of the brief (Markdown only)
- Refusing calls in languages other than English
- A feedback email link
- AI judges for summaries, kinds and severity

## Where the thinking is

- [docs/PRFAQ.md](docs/PRFAQ.md): the press release written first
- [docs/PRD.md](docs/PRD.md): the requirements and the quality bars
- [docs/DECISIONS.md](docs/DECISIONS.md): what was decided and why
- [docs/rounds/](docs/rounds/): the work, round by round, with each report

## Credits

- The checks in [docs/qa-kit/](docs/qa-kit/) are adapted from [ECC](https://github.com/affaan-m/ECC) (MIT licence, © 2026 Affaan Mustafa). ECC itself is not installed.
