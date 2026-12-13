# PQ-27 report: Claude as a second provider, a spec draft from a theme, and revenue at stake per theme

**Status:** Phase A DONE. Phase B RUN by the owner on 2026-12-11 for US$0.0706; the three spec drafts were rated blind on 2026-12-13 and a model per step is recommended below. Nothing merged. GitHub: left to the reviewer.

## Where it stands (2026-12-13)

**Done**
- Phase A: all four parts, `verify` and `e2e` green, pushed.
- Phase B run: all three models, no failures, results in `docs/day0/PQ-27-REMATCH.md`.
- The three drafts rated, and a model recommended per step.

**Not done**
- The words in `docs/WORDS-TO-APPROVE.md` and the privacy wording: a later round (the owner).
- The production model and the `AI_PROVIDER` default are unchanged.

**Exact next step:** the owner decides whether to change anything after the recommendation below. Then the reviewer reviews the branch.

**Batches:** none running. Both have ended: `msgbatch_01V7La4WJuk74jht8LSchgn8` and `msgbatch_01Nrxuw9uCp6kN2sWFx6Vtxv`.

## Spec ratings and the recommendation

The ratings were given by the reviewer, at the owner's request, not by the owner. They were blind: `which-model.json` was opened only after they were given. The rule written before the run says "the owner rated", so this departs from it.

| Draft | Model | Rating (reviewer) |
|---|---|---|
| A | `claude-haiku-5-5` | useful |
| B | `openai/gpt-oss-120b` | not useful |
| C | `claude-sonnet-5-5` | useful |

The pass mark, at least 2 of 3 useful (the builder's DRAFT), is met.

| Step | Recommended by the rule | Why |
|---|---|---|
| Extraction, with severity | `openai/gpt-oss-120b` (current) | All three pass; it is the cheapest |
| Theme grouping | keep `openai/gpt-oss-120b` | No model passes |
| Spec drafting | `claude-haiku-5-5` | Rated useful, no unverified quote, cheaper than Sonnet 5.5; the current model's draft was rated not useful |
| Ask | keep the current model | Not compared in this run |

The spec recommendation cannot be applied on its own: `AI_PROVIDER` switches every step at once. Using Haiku 5.5 for the spec alone needs a provider setting per step, and `models.ts` would need Haiku for the spec (it says Sonnet 5.5 now). Nothing was changed. Before any live use of Claude: zero data retention and new privacy wording (`docs/PRD.md` section 7).

## Phase B results

| | `gpt-oss-120b` (current) | Haiku 5.5 | Sonnet 5.5 |
|---|---|---|---|
| Recall (bar 80%) | 94% | 100% | 100% |
| Precision (bar 85%) | 97% | 100% | 100% |
| Severity right | 88% | 100% | 100% |
| Extraction cost | $0.0026 | $0.0043 | $0.0478 |
| Grouping agreement with the key (bar 75%) | 94% | 97% | 97% |
| Top three, all grouping the same findings | no | no | no |
| Top three, grouping what it read itself | no | yes | yes |

- **Extraction:** all three pass every bar, so the rule written before the run keeps the current model, the cheapest. Haiku 5.5 found everything and got every severity right for $0.0017 more over 12 calls: the owner may want to weigh that.
- **Grouping:** the rule says no model passes, so keep the current one. All three miss only the top three on the shared findings. Those are the current model's findings, whose severity ratings are known to push one key theme out of the top three (`docs/day0/RANKING-GAP.md`), so this bar most likely could not be met by any grouping: a flaw in how the builder set up the comparison. The rule is not changed after seeing the results.
- **Specs:** 43 quotes shown in the three drafts, 0 not found in their call. Ratings above; one draft per model is a first impression, not a measurement.

## What a visitor gets

- **Spec** (new view): pick a theme and read a one-page draft: problem, who asked, user stories, success metric, risks, open questions. Under every claim are the quotes it rests on. A claim with no checked quote is dropped, and "Who asked" is counted by code. "This claim is wrong" keeps a note. The draft downloads together with the brief. The demo shows drafts written by hand for the three top themes; on your own calls the AI writes them.
- **Revenue** (new view): paste or type what each customer pays in a year. Code shows the revenue behind each theme and, once you type an effort, its RICE score. No AI, and nothing is sent anywhere.
- **The AI behind the site does not change.** Claude is connected but off: it is used only where `AI_PROVIDER` is `anthropic`.

## Phase B plan

Run by the owner, on the 12 invented calls only. The command is `PINQUOTE_LIVE_GO=yes npm run eval`.

| Step | What is sent | Requests |
|---|---|---|
| 1. The current model (`openai/gpt-oss-120b`, through OpenRouter with zero data retention) | reads the 12 calls, groups what it read, groups the demo's findings, drafts one spec | 15 |
| 2. First Claude batch (Haiku 5.5 and Sonnet 5.5, each) | reads the 12 calls, groups the demo's findings, drafts one spec | 28 |
| 3. Second Claude batch | each Claude model groups what it read itself | 2 |

- **Compared:** extraction on recall (bar 80%), precision (bar 85%) and the safety gates; grouping, with every model given the same findings, on agreement with the key (bar 75%) and the top three themes. No model sees the key.
- **Three specs:** the same theme ("Bank feed reliability issues") drafted once by each of the three models, put in a random order in `private/pq-27/specs-to-rate.md`. Which model wrote which is in a second file, to be opened after rating.
- **Recommendation:** per step, the cheapest model that passes every bar; a tie keeps the current one (`docs/PRD.md` section 7, written before any run). The results go to `docs/day0/PQ-27-REMATCH.md`.
- **Estimated cost: at most US$0.81** (Claude $0.67 at the batch's half price, the current model $0.13 at a ceiling price set high on purpose). That assumes every answer runs to its token limit, so the real cost should be well under it. The run stops before it could pass $2.
- **Time:** a batch usually finishes within an hour. The run can be stopped and started again, and nothing is paid for twice.
- **Not changed by Phase B:** the production model and the `AI_PROVIDER` default.

## Parts

| Part | Done | Files changed | Note |
|---|---|---|---|
| 1. Claude for extraction, grouping, severity and Ask | yes | `src/lib/ai/models.ts`, `claude.ts`, `anthropic.ts`, `provider.ts`; `src/lib/live/handler.ts`; `src/lib/config.ts`, `src/lib/build/scan.ts` | One entry per step in `models.ts`. Severity is judged inside extraction. A missing key or an unknown `AI_PROVIDER` sends nothing: the visitor sees "Live mode is not set up on this server." and the server's log names the setting |
| 2. Spec drafter | yes | `src/lib/spec/`, `src/app/api/spec/route.ts`, `src/app/demo/Spec.tsx`, `src/live/spec.ts`, `src/demo/specText.ts`, `specs.json`; `src/feedback/store.ts`, `Feedback.tsx` | A claim is held to the same gate as an "Ask" answer, on the server and again in the browser |
| 3. Revenue and RICE | yes | `src/lib/insights/revenue.ts`, `src/app/demo/Revenue.tsx`, `src/revenue/store.ts`, `src/demo/revenue.json` | The demo's yearly values are marked invented |
| 4. Pass bars, PR/FAQ paragraph, cut order | yes | `docs/PRD.md` section 7, `docs/PRFAQ.md` | Committed before any Claude run (07e1f81) |
| Phase B run command | yes | `scripts/eval.ts`, `src/lib/day0/rematch.ts`, `batch.ts`; `package.json` | The dry run works. The live path has never met the real service |
| The package | by the owner | `package.json`, `package-lock.json` | `@anthropic-ai/sdk` 1.20.0, installed by the owner |

**Cost safety on every Claude request:** a `max_tokens` for each step (4,000 to 8,000); a prompt guessed at 100,000 tokens or more is not sent; a 429 or 529 is tried twice more with growing waits; at most two requests at once; at most 200 a day (`AI_DAILY_CALL_CAP`); one log line with step, prompt version, model, tokens in and out, dollars from the price table in code, and seconds. The current provider's path is unchanged.

## Checks

- `npm run verify`: exit 0; 526 tests in 39 files, build, and the scan of the built site (103 files, no key and no setting name).
- `npm run e2e`: exit 0; 172 passed, none skipped, on a computer's and a phone's screen.
- No test calls the network or an AI. The tests of the SDK give it a stand-in for the network.

## Screenshots

`screenshots/pq-27/` (not committed): the Spec and Revenue views, computer and phone, light and dark.

## Checker

Not run. The project's round skill runs it for a round started with "next"; this one was pasted, and a checker was not asked for.

## Live runs

One, `npm run eval`, typed by the owner, 2026-12-11 10:41 UTC: `openai/gpt-oss-120b`, `claude-haiku-5-5` and `claude-sonnet-5-5`; US$0.0706 in all; prompt hash f875b9d90771, spec instructions 8091540ccda0. Tokens and seconds were printed in the owner's terminal and are not in the results file.

## New wording (DRAFT)

82 sentences, each word for word with where it shows, in rows 1 to 82 of `docs/WORDS-TO-APPROVE.md`:

- Rows 1 to 28: the Revenue view, and one sentence on the privacy page.
- Rows 29 to 61: the Spec view, marking a claim wrong, and one sentence on the privacy page.
- Rows 62 to 82: the claims of the demo's three hand-written drafts.

## Assumptions made

- "3 specs" is one theme drafted by each of the three models, so that the owner compares like with like. It is one sample per model: a first impression, not a measurement.
- The pass mark "at least 2 of 3 specs useful" is the builder's proposal.
- Starting models: Haiku 5.5 for extraction; Sonnet 5.5 for grouping, Ask and the spec. In the rematch both get the same effort for the same step.
- The rematch reads the 12 calls, not the 4 of set B.
- The cost limits in the round file are applied to Claude. The current provider keeps the limits it had: a token limit on every request, a daily cap on runs, up to four requests at once.
- RICE: Impact is the theme's average severity weight (3, 2, 1); Confidence is the number of findings with a checked quote.
- Claude's server-side `fallbacks` option is off: it would answer with a third model.
- "Delete everything" now removes the revenue table too. Its question ("Delete your calls, results and feedback from this browser?") is approved wording and was left as it is.

## Questions

- For the reviewer:
  1. Should "two at once" and "no prompt of 100,000 tokens" also apply to the current provider's path?
- For the owner:
  1. Do you want a later round to let the spec step use Claude while the other steps stay on the current provider?

## The 4D lines

- **Measured:** AI metrics: the table under "Phase B results", one run of each model, and the reviewer's blind rating of one draft per model (2 of 3 useful). Code checks: 0 quotes in the demo's drafts that are not in their call; every revenue figure adds up again from the table. User metrics: none; no one outside has used these views.
- **Cut, and why:** nothing from the cut order. Made smaller, and recorded in `docs/DECISIONS.md`: the demo's drafts are hand-written; a draft from your own calls is not saved over a reload; the table is pasted text, not an uploaded spreadsheet; the daily cap is counted in each server's memory.
- **Left for Deploy:** *feedback*: marks on claims stay in the visitor's browser until exported. *Monitoring*: one log line per request, and no total across servers. *Improvement*: decide on the recommended spec model; time a full live run on Claude, never measured; before any live switch, zero data retention (it needs a sales agreement with Anthropic) and new privacy wording.

## Closing lines

- **Out of scope this round:** switching the live site to Claude; changing the privacy page for it.
- **One failure that would surprise a junior engineer:** Anthropic's SDK reads the server address, a second sign-in token and its log level from environment variables, and its debug log holds whole requests. A stray variable could send customers' words somewhere else or into the logs. All three are now set in code, and a test sets the variables and checks they are ignored.
- **Predicted against actual:** the round file predicted no number.
- **Did we solve the right problem?** A theme now leads to a sourced draft and a figure in money; the reviewer found two of three drafts useful; no product manager has tried one.
