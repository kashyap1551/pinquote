# Pinquote

Pinquote reads a small company's sales and customer service conversations. It shows what is costing it customers, where each fix belongs, and what to say next time.

![The home page on a computer: the headline "See what is costing you customers, in their own words", two buttons, and a card of the example with 5 customers, all of them lost](docs/pictures/showcase/desktop-home.png)

[Live site](https://pinquote.vercel.app) · [The demo for product managers](https://pinquote.vercel.app/demo)

Every conversation, company and customer shown here is invented. Still being built: this is an early version, and more features are on the way. The business report below is on the branch `week-1228` and not on the live site yet.

## What it does

For the owner or team lead of a company with about 5 to 50 people, who can't listen to every conversation:

- **Business report.** At most five main problems. Each shows how many customers raised it, how many of them were lost, their exact words, and whether the fix belongs in the offer, in what is promised, in a missing answer or in how people are handled.
- **Answer guide.** For each hard question: what customers asked, what was said, and a clear, true answer. Without one, the words of your own description, or "Nobody has a good answer yet."
- **Follow-up.** Mark a problem as fixed on a date. Later conversations show whether customers still raise it.

It hides your team's names and ranks no one. What was seen with only, or almost only, one person stays out of the main problems, unless that person is the owner, says so, and showing it would point at no colleague.

![The example report: the most important problem at the top, then the first main problem with two quotes](docs/pictures/showcase/report.png)

Open `/example` for a finished report on an invented company, with no code and nothing to type. Its result is a real one from the AI. `/example/shop` shows the report of an invented online shop, made from its help desk tickets; there the AI's answers are written by hand. Your own conversations need an access code. Ask for one at [contact@chinmaykashyap.com](mailto:contact@chinmaykashyap.com).

## Tested on 60 invented conversations

Not tested with users yet. One invented company, 60 invented conversations, ten problems planted in them and 20 conversations with nothing wrong. Claude Haiku 5.5 read all 60 three times. These are all three runs:

| Check | To pass | Run 1 | Run 2 | Run 3 |
|---|---|---|---|---|
| Quotes shown that are not in the conversation | 0 | 0 of 109 | 0 of 114 | 0 of 111 |
| Planted problems found | at least 8 of 10 | 9 | 9 | 9 |
| Conversations with nothing wrong used for a main problem | at most 1 of 20 | 0 | 1 | 0 |
| Fix placed correctly | at least 7 of 10 | 9 | 8 | 9 |
| Cost of reading all 60 | | $0.057 | $0.058 | $0.057 |

**Read these numbers with care.** The same family of AI models wrote the test conversations, the planted answers and much of this product. Real conversations are messier, and real problems are not planted. The example company shows run 1. A rule in the code was corrected afterwards (PQ-66): the same saved answers then give 10, 9 and 10 problems found and 10, 8 and 10 fixes placed. That is a correction made after seeing the result, not a new test. A test on four companies that Pinquote has never seen is prepared and has not been run. More in [docs/EVALUATION.md](docs/EVALUATION.md) and the [report of that round](docs/rounds/PQ-59-report.md).

## How the report is made

You add text files, subtitles, WhatsApp chats, saved emails (.eml) or emails copied into a text file, a table of messages or of reviews, a help desk's ticket file (.json: Zendesk, Freshdesk, Intercom, HubSpot, Gorgias), or recordings. Your browser reads them and finds the speakers, the date, the customer and the result, and asks you when it is not sure. Of a help desk's file, internal notes and automatic messages are left out, the newest 60 tickets are read, and the page says how many there were and which days they cover. When a newer file comes after the list is full, the page offers to read the newer tickets instead, and can take that back. A file that is damaged or cut off is not read, and the page says so. Code takes out email addresses, phone numbers and your team's list. Claude Haiku 5.5 reads one conversation at a time and lists moments, each with an exact quote. Code finds each quote in the lines it names, or drops it. The AI then puts the moments together into problems, and code does all the counting.

A main problem needs at least two customers. With fewer than five sales calls behind it, the report says that there are too few to conclude anything about won and lost.

## The first version, for product managers

The first version of Pinquote turns customer calls into a roadmap a product manager can defend. It is still here, at `/demo` and `/add`, and it is what the live site shows today (there, recordings are mp3, m4a, wav or webm, up to 25 MB; the branch takes more).

![The demo on a computer: the top themes ranked by how many customers raised them, with the customers' exact quotes for the chosen theme beside them](docs/pictures/showcase/desktop-hero.png)

- **Themes ranked by customers.** Up to 12 calls, each quote checked by code, themes ranked by how many different customers raised them.
- **Revenue at stake.** Each theme adds up the yearly value of the customers who raised it, each customer once. You type an effort and code works out a RICE score. No AI is involved, and the demo's yearly values are invented.
- **Spec drafts on Claude.** With your own calls, Claude Haiku 5.5 drafts a spec for a theme from its checked quotes, and code leaves out every claim that cites none. The demo's drafts are written by hand.
- **Recordings.** mp3, m4a, wav, webm, mp4 or mov, up to 800 MB and 60 minutes. Voxtral Small writes them down, and you check who spoke. This works for the business report too.

How it works, with a drawing: [docs/HOW-IT-WORKS.md](docs/HOW-IT-WORKS.md).

## Your data

Your calls, names, results, revenue table and marks stay in your browser. There are no accounts and no database, and the server keeps and logs nothing of a call or a conversation. The demo sends nothing. In live mode, code takes out email addresses and phone numbers from a call's text first (it can miss some, and names are sent as written), and then each step goes to one provider. A recording's sound is sent as it is: nothing can take a spoken name or number out of it.

| Step | Goes to | What is kept there |
|---|---|---|
| A recording: its sound, written down and marked for who spoke | OpenRouter, `mistralai/voxtral-small-24b-2507` | Asked for with zero data retention, as below. This site saves no recording |
| Finding the themes: the lines of your calls | OpenRouter, `openai/gpt-oss-120b` | Every request asks for providers with zero data retention that do not collect your data |
| "Ask your customers": your question and the checked quotes | OpenRouter, the same model | The same |
| The business report: your description without the list of your team, the lines of one conversation at a time, then one-sentence summaries | Anthropic, `claude-haiku-5-5` | **Not zero data retention.** See below |
| "Draft the spec": the theme's name and its checked quotes | Anthropic, `claude-haiku-5-5` | **Not zero data retention.** See below |

A second way for recordings is kept as a fallback and is **not in use**: Groq writes the words down and Claude Haiku at Anthropic marks who spoke. It is not zero data retention; Groq's [page on your data](https://console.groq.com/docs/your-data) says it may log inputs and outputs to fix errors or look into abuse: "These logs are retained for up to 30 days, unless legally required to retain longer." Read on 2026-12-13.

On OpenRouter, its [page on zero data retention](https://openrouter.ai/docs/guides/features/zdr) says: "For inference content covered by OpenRouter’s ZDR policy, we do not retain prompts or responses after processing, except when you explicitly choose to have us store them or when retention is needed for CSAM review, reporting, and related legal preservation." Its [page on choosing providers](https://openrouter.ai/docs/guides/routing/provider-selection) says that "Safety Retention endpoints (which may retain prompts and responses from any request, only to prevent abuse, and don't train on them) are also eligible unless your privacy settings or guardrail are set to ZDR only." Read on 2026-12-13. Checked the same day: the account this site uses is set to "ZDR only" for "All other models", the group that covers `openai/gpt-oss-120b` (run by other companies, not by OpenAI) and Voxtral Small, so Safety Retention endpoints are not used for them. The account also requires zero-data-retention endpoints for Anthropic models asked for through OpenRouter; this site asks for none that way, and that setting does not reach its requests to Claude, which go straight to Anthropic.

On Anthropic, its two pages do not say the same thing, so count on the longer time. Its [API documentation on data retention](https://platform.claude.com/docs/en/manage-claude/api-and-data-retention) says: "Conversation content (your prompts and Claude’s outputs) is not retained by default; the exception is Covered Models, which require 30-day retention." (Claude Haiku 5.5 is not on its list of Covered Models.) It also says that "if a chat or session is flagged, Anthropic may retain inputs and outputs for up to 2 years." Its [privacy centre](https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-my-organization-s-data) says: "For Anthropic API users, we automatically delete inputs and outputs on our backend within 30 days of receipt or generation, except:" and lists exceptions, among them its Usage Policy and the law. Both were read on 2026-12-13.

The spec step can instead go through OpenRouter, to Claude Haiku 5.5 on endpoints with zero data retention, with the setting `SPEC_ZDR`. **It is off**, so the above about the spec step stands. A live check on 2026-12-16 drafted one spec that way, answered by Google, for about $0.0013. OpenRouter's [list of such endpoints](https://openrouter.ai/api/v1/endpoints/zdr) names Claude Haiku 5.5 from Google and from Amazon Bedrock. Their own pages do not settle it for this model by name: Google's says Claude Haiku models without Anthropic's Cyber Verification Program "aren't subject to 30-day abuse-monitoring logging" but lists Haiku 5.5 as logged when that program is on for it, which I cannot see; Amazon's says Bedrock "doesn't share your content with model providers under any mode" and that under its default mode "AWS may retain your inputs and outputs for abuse detection", and does not name Haiku 5.5 (both read 2026-12-16; [the quotes and links](docs/day0/PQ-49-VENDOR-PAGES.md)). The site's words for the switch being on wait for the reviewer; until then it stays off. The setting `AI_PROVIDER` is a kill switch: set to anything, the spec step goes to OpenRouter like the others, and recordings stay there, whichever way is the default. Live mode never uses a Batch API.

## What I'm proud of

- **The AI has to show its proof.** It reads and groups; code finds each quote in the customer's own lines and computes every count. On the first test run, quotes the model had stitched together across the interviewer were refused by the code, which is what it is there for.
- **Nothing paid runs without my say-so.** Tests never call an AI or the network. A live run needs an explicit go and prints its tokens, time and cost first; the first live check cost $0.0043 (2026-12-09), and the three paid runs since cost $0.14 in all, and the two on 2026-12-16 about $0.06 more. The night of 2026-12-25 cost $0.70, under a limit of $10 that I set: the tests of the business report and of eight recordings.
- **A click shows its result where you are looking.** A walk through an early demo found a click that jumped 1,600 px down the page. Now everything opens in place, and a browser test presses every control it finds: 793 of 921 on 2026-12-09, the rest skipped with a stated reason, none with no visible result.

## Built with

Next.js, React, TypeScript and Tailwind; `openai/gpt-oss-120b` through Groq (the Day 0 test runs) and OpenRouter (live mode); Claude Haiku 5.5 through Anthropic's API for the business report and the spec draft; Voxtral Small through OpenRouter for recordings (Whisper through Groq with Claude Haiku kept as a fallback); hosted on Vercel; Playwright and vitest for the checks. The checks in [docs/qa-kit/](docs/qa-kit/) are adapted from [ECC](https://github.com/affaan-m/ECC) (MIT licence, © 2026 Affaan Mustafa).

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

Live mode on your own copy needs your own OpenRouter key, an Anthropic key for the business report and the spec draft, and an access code, kept in `.env.local` and never committed. The steps are in [docs/DEPLOY.md](docs/DEPLOY.md).

## Status and limits

- **The business report has only met invented conversations,** and all the paid runs were made on one computer, not on the live site. No ticket file from a real help desk account has been read yet. In a test with 8 recordings read by computer voices, 95.5% of the words and 97.0% of the speakers were right. With two customers in one call only 74.8% of the speakers were right, so check them.
- **Two providers handle a recording in a report:** its sound goes to OpenRouter and Mistral, its text later to Anthropic.
- Online at the live site, still being built. Live mode, for your own calls, is on behind the access code; the demo needs none (checked 2026-12-09).
- The first version was tested on invented calls with one model. On 2026-12-08 it found 30 of 32 planted findings, and every kept quote was on its right line. Its top three themes still differ from my answer key's, and one browser test failed now and then in early runs; I have not shown why. Other programs on my computer used the same port for their own tests, which may be the cause: on a port of its own, three full runs in a row all passed (2026-12-16). The details are in [docs/EVALUATION.md](docs/EVALUATION.md).
- New paths are barely tried. Recordings have been tested only on computer voices, never on a real call. The hardest test so far (2026-12-16) used 12 recordings: two invented calls read by computer voices, with a cafe, a phone line, crosstalk and a quiet customer added by code of mine. Voxtral Small got every speaker and every key quote right, for about $0.05; these are computer voices with added noise, not real calls, real rooms or other accents. Spec drafting with Claude has met the real service twice, once straight to Anthropic and once through OpenRouter (2026-12-16), one draft each, on my computer and not on the live site.
- Not built: a PDF of the brief, .vtt and .srt uploads for "Add calls" (the business report takes them), filters by company size or role, a language check, a feedback link. Your results stay in your own browser. The full list is in [docs/LIMITS.md](docs/LIMITS.md).

More: [how it works](docs/HOW-IT-WORKS.md) · [PR/FAQ](docs/PRFAQ.md) · [requirements](docs/PRD.md) · [decisions](docs/DECISIONS.md) · [the work, round by round](docs/rounds/)

Built by Chinmay Kashyap as a product portfolio project, with Claude Code as the builder.
