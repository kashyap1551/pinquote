# PQ-43 report: zero data retention for spec drafts

**Status:** DONE, with one thing only the owner can do: the check against the real service. Branch `overnight-1216`. No paid call, no `PINQUOTE_LIVE_GO`, no key read. The setting is off, so the live site is unchanged.

## What exists now

| Piece | Where | Held by |
|---|---|---|
| The comparison: 7 options, each with links, what the page says, what could not be confirmed, the price | `docs/day0/PQ-43-ZDR-COMPARISON.md` | read on 2026-12-16 |
| The switch `SPEC_ZDR` (on only when exactly `on`) | `src/lib/ai/provider.ts`, `models.ts`, `config.ts` | `tests/specZdr.test.ts` (bars 1 to 5) |
| The owner's check `npm run eval -- --spec-zdr [--dry]` | `src/lib/day0/specZdrCheck.ts`, `scripts/eval.ts` | `tests/specZdrCheck.test.ts` (8 tests, bar 7) |
| Proposed privacy words (DRAFT, not on the site) | `private/PQ-43-privacy-words.md` (git ignores it) | for the owner to approve |

## The finding

Claude Haiku 5.5, the model the owner chose for spec drafts, is on OpenRouter's public list of zero-data-retention endpoints (Google, Amazon Bedrock) at **$0.10 in and $0.50 out per million tokens**, the same as Anthropic's own price. Anthropic's own endpoint is not on the list; its zero retention is by agreement with sales. So the switch is a change of route and model name; the site's requests to OpenRouter already ask for zero retention.

## Pass bars, against what happened

1. Off by default, nothing else changes: **met** (setting exact-`on` only; the old tests pass unchanged).
2. On: right way out: **met** (stand-in: one address, model `anthropic/claude-haiku-5.5`, provider options equal to the site's; needs the OpenRouter key, not Anthropic's).
3. Fail closed: **met** (a 404 from the stand-in fails the draft; nothing goes to Anthropic).
4. Only the spec step moves: **met.**
5. Kill switch: **met.**
6. Comparison: **met** (7 options with links, price and where it was read). Not all pages could be opened: Anthropic's pricing page, AWS's price page and OpenAI's prices were not read; the comparison says so.
7. The owner's check: **met.** `npm run eval -- --spec-zdr --dry` sends nothing and prints the plan, "at most 6 requests and $0.05", the live command; the stand-in run used 1 request, worst case allowed $0.0073. A real run without the go sends nothing and reads no settings file.
8. `npm run verify`: **exit 0** (51 files, 652 tests, build and bundle scan OK). `npm run e2e`: the three runs of PQ-46, on this same code, are in `docs/rounds/PQ-46-report.md`; the PQ-42 run (306 passed, 2 skipped) was before PQ-43's code.

## What I cannot tell you

- **The request has not met the real service.** The stand-in proves what we send, not that OpenRouter accepts it: that is what the owner's check is for. If no endpoint answers, the check says FAIL and nothing is lost; the fallbacks are in the comparison.
- I read OpenRouter's list; I did not read Google's or Amazon's own terms in full. The list is OpenRouter's statement, not theirs, and it changes (the comparison names a rule change of 18 October 2026 for Google's own models).
- Whether Haiku 5.5 through Google or Amazon drafts as well as through Anthropic is the same model, but not tested live here.
- OpenRouter's own fee on credits is not in the per-token price.

## Measured

- **AI metrics:** none: no AI call. The check prints tokens, time and cost when the owner runs it.
- **User metrics:** none yet.

## Cut, and why

- No change to the privacy page, the consent sentence or the note beside "Draft the spec": new words need the owner's approval (CLAUDE.md rule 9 and 10). They are drafted in `private/`.
- No direct Bedrock or Vertex route: a new account, keys and code for nothing the OpenRouter route does not give.

## Left for Deploy

- **Feedback:** the owner runs the check (MORNING.md) and approves or changes the draft words.
- **Monitoring:** after the switch is turned on, the existing `ai step=spec ...` log line shows the model; the check also prints which provider OpenRouter says answered, to compare with the list.
- **Improvement:** read the list again on the day the setting is turned on; rerun the check then.

## Checker, live runs, new wording

Checker: not run. Live AI runs: none. New wording on the site: none.

## Closing lines

- **Out of scope:** turning the setting on in the live site; the privacy words.
- **One failure that would surprise a junior engineer:** a "fallback to Anthropic if OpenRouter fails" would look kind and would quietly break the promise; the switch fails closed on purpose.
- **Did we solve the right problem?** The problem is "visitors' quotes should not be kept by anyone". This gives a way, at the same price; it is not on until the words say it.
