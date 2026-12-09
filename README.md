# Pinquote

Pinquote turns customer call transcripts into a roadmap a product manager can defend, with the customer's own words behind every line.

[Live site](https://pinquote.vercel.app) · [Demo, no sign-up](https://pinquote.vercel.app/demo)

![The demo on a computer: the top themes ranked by how many customers raised them, with the customers' exact quotes for the chosen theme beside them](docs/pictures/demo-theme-light.jpg)

Every call and customer shown here is invented.

## How it works

- You add up to 12 calls as text, one customer for each. Code takes out email addresses and phone numbers and shows you what will be sent.
- An AI model lists what each customer raised, with their exact words and the line they said it on.
- Code checks every quote against its call (a quote it cannot find is never shown), then counts how many different customers raised each theme and ranks the themes.
- You can filter by plan or country, open any quote in its call, ask a question that is answered only from the quotes, and download a one-page brief.
- The demo does all of this on 12 invented calls and calls no AI.

## What I'm proud of

- **The AI has to show its proof.** It reads and groups; code finds each quote in the customer's own lines and computes every count. On the first test run, quotes the model had stitched together across the interviewer were refused by the code, which is what it is there for.
- **Nothing paid runs without my say-so.** Tests never call an AI or the network. A live run needs an explicit go and prints its tokens, time and cost first; the one live check cost $0.0043 (2026-12-09).
- **A click shows its result where you are looking.** A walk through an early demo found a click that jumped 1,600 px down the page. Now everything opens in place, and a browser test presses every control it finds: 793 of 921 on 2026-12-09, the rest skipped with a stated reason, none with no visible result.

## Built with

Next.js, React, TypeScript and Tailwind; `openai/gpt-oss-120b` through Groq (the Day 0 test runs) and OpenRouter (live mode); hosted on Vercel; Playwright and vitest for the checks. The checks in [docs/qa-kit/](docs/qa-kit/) are adapted from [ECC](https://github.com/affaan-m/ECC) (MIT licence, © 2026 Affaan Mustafa).

## Run it locally

Needs Node 24.

```
npm ci
npm run dev                          # http://localhost:3000, the demo works with no key
npm run verify                       # types, lint, tests, build, a scan of what is served
npm run e2e:install && npm run e2e   # the pages in a real browser
```

Live mode on your own copy needs your own OpenRouter key and an access code, kept in `.env.local` and never committed. The steps are in [docs/DEPLOY.md](docs/DEPLOY.md).

## Status and limits

- Online at the live site. Live mode is on behind an access code that I hand out; the demo needs none (checked 2026-12-09).
- Tested on invented calls with one model. On 2026-12-08 it found 30 of 32 planted findings, and every kept quote was on its right line. Its top three themes still differ from my answer key's, and one browser test fails now and then; I have not found why. The details are in [docs/EVALUATION.md](docs/EVALUATION.md).
- Not built: a PDF of the brief, .vtt and .srt uploads, filters by company size or role, a language check, a feedback link. Your results stay in your own browser. The full list is in [docs/LIMITS.md](docs/LIMITS.md).

More: [how it works](docs/HOW-IT-WORKS.md) · [PR/FAQ](docs/PRFAQ.md) · [requirements](docs/PRD.md) · [decisions](docs/DECISIONS.md) · [the work, round by round](docs/rounds/)

Built by Chinmay Kashyap as a product portfolio project, with Claude Code as the builder.
