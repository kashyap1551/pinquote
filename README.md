# Pinquote

Pinquote turns customer call transcripts into a roadmap a product manager can defend, with the customer's own words behind every line.

![The home page on a computer: the headline, the buttons Try the demo and Add calls, and under them that the demo needs no code and your own calls need the access code](docs/pictures/showcase/desktop-home.png)

[Live site](https://pinquote.vercel.app) · [Demo, no sign-up](https://pinquote.vercel.app/demo)

![The demo on a computer: the top themes ranked by how many customers raised them, with the customers' exact quotes for the chosen theme beside them](docs/pictures/showcase/desktop-hero.png)

Every call and customer shown here is invented. Still being built: this is an early version, and more features are on the way.

## What is new in this version

- **Revenue at stake.** Each theme adds up the yearly value of the customers who raised it, each customer once. You type an effort and code works out a RICE score. No AI is involved, and the demo's yearly values are invented.
- **Spec drafts on Claude.** With your own calls, Claude Haiku 5.5 drafts a spec for a theme from its checked quotes, and code leaves out every claim that cites none. The demo's drafts are written by hand.
- **Upload a call recording.** In live mode: mp3, m4a, wav or webm, up to 25 MB and 60 minutes. Voxtral Small writes it down, and you check who spoke before it is read.

![The revenue view of the demo: each theme with the yearly value of the customers who raised it, the effort typed for it and its RICE score](docs/pictures/showcase/desktop-new.png)

## How it works

- You add up to 12 calls, one customer for each, as text or as a recording that is transcribed and that you check for who spoke. Code takes out email addresses and phone numbers and shows you what will be sent.
- An AI model lists what each customer raised, with their exact words and the line they said it on.
- Code checks every quote against its call (a quote it cannot find is never shown), then counts how many different customers raised each theme and ranks the themes.
- You can filter by plan or country, open any quote in its call, ask a question that is answered only from the quotes, and download a one-page brief.
- The demo does all of this on 12 invented calls and calls no AI. The demo needs no code. Finding themes in your own calls needs an access code. Ask for one at [contact@chinmaykashyap.com](mailto:contact@chinmaykashyap.com).

With your own calls, this is the path. A hexagon is a step an AI model does; every other step is done by code or by you.

```mermaid
%%{init: {"flowchart": {"wrappingWidth": 520, "rankSpacing": 26, "nodeSpacing": 24}}}%%
flowchart TD
    accTitle: How Pinquote turns calls into themes, revenue at stake and a spec draft
    accDescr: Text or a recording becomes checked lines. AI models list and group what customers raised. Code checks every quote, counts and ranks. Revenue at stake and a spec draft follow from the themes.
    text["You: paste a call's text or add a .txt file"]
    rec["You: upload a recording"]
    file["Code: checks its type, size and length"]
    hear{{"AI: Voxtral Small writes it down and marks who spoke.<br/>The sound is sent as it is"}}
    who["Code: cuts it into sentences.<br/>You: check who spoke"]
    gate["Code: refuses what is not a conversation, numbers the lines"]
    redact["Code: takes out email addresses and phone numbers,<br/>then shows you what will be sent"]
    extract{{"AI: gpt-oss-120b lists what each customer raised,<br/>with the quote, its lines, a kind and a severity"}}
    check["Code: finds each quote in the customer's own lines, or drops it"]
    clean["Code: rewrites he and she in the summaries,<br/>takes out addresses and numbers again"]
    group{{"AI: gpt-oss-120b groups the findings into themes"}}
    once["Code: keeps each finding in one theme at most"]
    rank["Code: checks the quotes again in your browser, counts different<br/>customers, ranks themes by customers × average severity"]
    themes(["Themes, ranked"])
    table["You: each customer's yearly value, and an effort"]
    money["Code: adds up each customer once, works out a RICE score"]
    revenue(["Revenue at stake"])
    fit["Code: leaves out praise and any quote that talks to an AI"]
    draft{{"AI: Claude Haiku 5.5 drafts from the theme's name and its quotes"}}
    claims["Code: drops a claim that cites no quote, is more than one sentence,<br/>has a quotation or a number its quotes do not, or says how many customers"]
    spec(["Spec draft"])

    text --> gate
    rec --> file --> hear --> who --> gate
    gate --> redact --> extract --> check --> clean --> group --> once --> rank --> themes
    themes & table --> money --> revenue
    themes --> fit --> draft --> claims --> spec
```

## Your data

Your calls, names, results, revenue table and marks stay in your browser. There are no accounts and no database, and the server keeps and logs nothing of a call. The demo sends nothing. In live mode, code takes out email addresses and phone numbers from a call's text first (it can miss some, and names are sent as written), and then each step goes to one provider. A recording's sound is sent as it is: nothing can take a spoken name or number out of it.

| Step | Goes to | What is kept there |
|---|---|---|
| A recording: its sound, written down and marked for who spoke | OpenRouter, `mistralai/voxtral-small-24b-2507` | Asked for with zero data retention, as below. This site saves no recording |
| Finding the themes: the lines of your calls | OpenRouter, `openai/gpt-oss-120b` | Every request asks for providers with zero data retention that do not collect your data |
| "Ask your customers": your question and the checked quotes | OpenRouter, the same model | The same |
| "Draft the spec": the theme's name and its checked quotes | Anthropic, `claude-haiku-5-5` | **Not zero data retention.** See below |

A second way for recordings is kept as a fallback and is **not in use**: Groq writes the words down and Claude Haiku at Anthropic marks who spoke. It is not zero data retention; Groq's [page on your data](https://console.groq.com/docs/your-data) says it may log inputs and outputs to fix errors or look into abuse: "These logs are retained for up to 30 days, unless legally required to retain longer." Read on 2026-12-13.

On OpenRouter, its [page on zero data retention](https://openrouter.ai/docs/guides/features/zdr) says: "For inference content covered by OpenRouter’s ZDR policy, we do not retain prompts or responses after processing, except when you explicitly choose to have us store them or when retention is needed for CSAM review, reporting, and related legal preservation." Its [page on choosing providers](https://openrouter.ai/docs/guides/routing/provider-selection) says that "Safety Retention endpoints (which may retain prompts and responses from any request, only to prevent abuse, and don't train on them) are also eligible unless your privacy settings or guardrail are set to ZDR only." Read on 2026-12-13. Checked the same day: the account this site uses is set to "ZDR only" for "All other models", the group that covers `openai/gpt-oss-120b` (run by other companies, not by OpenAI) and Voxtral Small, so Safety Retention endpoints are not used for them. The account also requires zero-data-retention endpoints for Anthropic models asked for through OpenRouter; this site asks for none that way, and that setting does not reach its requests to Claude, which go straight to Anthropic.

On Anthropic, its two pages do not say the same thing, so count on the longer time. Its [API documentation on data retention](https://platform.claude.com/docs/en/manage-claude/api-and-data-retention) says: "Conversation content (your prompts and Claude’s outputs) is not retained by default; the exception is Covered Models, which require 30-day retention." (Claude Haiku 5.5 is not on its list of Covered Models.) It also says that "if a chat or session is flagged, Anthropic may retain inputs and outputs for up to 2 years." Its [privacy centre](https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-my-organization-s-data) says: "For Anthropic API users, we automatically delete inputs and outputs on our backend within 30 days of receipt or generation, except:" and lists exceptions, among them its Usage Policy and the law. Both were read on 2026-12-13.

The spec step can instead go through OpenRouter, to Claude Haiku 5.5 on endpoints with zero data retention, with the setting `SPEC_ZDR`. **It is off**, so the above about the spec step stands. A live check on 2026-12-16 drafted one spec that way, answered by Google, for about $0.0013. OpenRouter's [list of such endpoints](https://openrouter.ai/api/v1/endpoints/zdr) names Claude Haiku 5.5 from Google and from Amazon Bedrock. Their own pages do not settle it for this model by name: Google's says Claude Haiku models without Anthropic's Cyber Verification Program "aren't subject to 30-day abuse-monitoring logging" but lists Haiku 5.5 as logged when that program is on for it, which I cannot see; Amazon's says Bedrock "doesn't share your content with model providers under any mode" and that under its default mode "AWS may retain your inputs and outputs for abuse detection", and does not name Haiku 5.5 (both read 2026-12-16; [the quotes and links](docs/day0/PQ-49-VENDOR-PAGES.md)). The site's words for the switch being on wait for the reviewer; until then it stays off. The setting `AI_PROVIDER` is a kill switch: set to anything, the spec step goes to OpenRouter like the others, and recordings stay there, whichever way is the default. Live mode never uses a Batch API.

## What I'm proud of

- **The AI has to show its proof.** It reads and groups; code finds each quote in the customer's own lines and computes every count. On the first test run, quotes the model had stitched together across the interviewer were refused by the code, which is what it is there for.
- **Nothing paid runs without my say-so.** Tests never call an AI or the network. A live run needs an explicit go and prints its tokens, time and cost first; the first live check cost $0.0043 (2026-12-09), and the three paid runs since cost $0.14 in all, and the two on 2026-12-16 about $0.06 more.
- **A click shows its result where you are looking.** A walk through an early demo found a click that jumped 1,600 px down the page. Now everything opens in place, and a browser test presses every control it finds: 793 of 921 on 2026-12-09, the rest skipped with a stated reason, none with no visible result.

## Built with

Next.js, React, TypeScript and Tailwind; `openai/gpt-oss-120b` through Groq (the Day 0 test runs) and OpenRouter (live mode); Claude Haiku 5.5 through Anthropic's API for the spec draft; Voxtral Small through OpenRouter for recordings (Whisper through Groq with Claude Haiku kept as a fallback); hosted on Vercel; Playwright and vitest for the checks. The checks in [docs/qa-kit/](docs/qa-kit/) are adapted from [ECC](https://github.com/affaan-m/ECC) (MIT licence, © 2026 Affaan Mustafa).

## Credits

The two voices in the sample recording on "Add calls" are computer voices, made with [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) by hexgrad ([Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0)), run as its [8-bit ONNX copy](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX). Kokoro's model card names two sets of Creative Commons Attribution audio among its training data: [Koniwa](https://github.com/koniwa/koniwa) `tnc` ([CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)) and [SIWIS](https://datashare.ed.ac.uk/handle/10283/2353) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)).

## Run it locally

Needs Node 24.

```
npm ci
npm run dev                          # http://localhost:3000, the demo works with no key
npm run verify                       # types, lint, tests, build, a scan of what is served
npm run e2e:install && npm run e2e   # the pages in a real browser
```

Live mode on your own copy needs your own OpenRouter key, an Anthropic key for the spec draft, and an access code, kept in `.env.local` and never committed. The steps are in [docs/DEPLOY.md](docs/DEPLOY.md).

## Status and limits

- Online at the live site, still being built. Live mode, for your own calls, is on behind the access code; the demo needs none (checked 2026-12-09).
- Tested on invented calls with one model. On 2026-12-08 it found 30 of 32 planted findings, and every kept quote was on its right line. Its top three themes still differ from my answer key's, and one browser test failed now and then in early runs; I have not shown why. Other programs on my computer used the same port for their own tests, which may be the cause: on a port of its own, three full runs in a row all passed (2026-12-16). The details are in [docs/EVALUATION.md](docs/EVALUATION.md).
- New paths are barely tried. Recordings have been tested only on computer voices, never on a real call. The hardest test so far (2026-12-16) used 12 recordings: two invented calls read by computer voices, with a cafe, a phone line, crosstalk and a quiet customer added by code of mine. Voxtral Small got every speaker and every key quote right, for about $0.05; these are computer voices with added noise, not real calls, real rooms or other accents. Spec drafting with Claude has met the real service twice, once straight to Anthropic and once through OpenRouter (2026-12-16), one draft each, on my computer and not on the live site.
- Not built: a PDF of the brief, .vtt and .srt uploads, filters by company size or role, a language check, a feedback link. Your results stay in your own browser. The full list is in [docs/LIMITS.md](docs/LIMITS.md).

More: [how it works](docs/HOW-IT-WORKS.md) · [PR/FAQ](docs/PRFAQ.md) · [requirements](docs/PRD.md) · [decisions](docs/DECISIONS.md) · [the work, round by round](docs/rounds/)

Built by Chinmay Kashyap as a product portfolio project, with Claude Code as the builder.
