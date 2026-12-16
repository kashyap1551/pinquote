# PQ-49 report: privacy words for zero retention, ready behind the switch

**Status:** DONE on branch `pq-49-zdr-words`. No paid call. `SPEC_ZDR` is set nowhere and the site's words are unchanged while it is off. **Every new word is DRAFT** for the reviewer.

## What was done

| Item | Result |
|---|---|
| 1. Both live results recorded | `docs/day0/PQ-49-RESULTS.md` (PQ-42: Voxtral 100% speakers and key quotes on 12 hard recordings, $0.0496; the whole run $0.0566; Groq with Haiku failed its bars. PQ-43: one spec through OpenRouter, answered by Google, $0.0013, as the owner reported; the run's printed output is not in the repository, and the file says so). Two lines in `docs/DECISIONS.md`. The README now says the 12 recordings were **computer voices with added noise, not real calls**, and that spec drafting has met the real service twice. The run's own file `docs/day0/PQ-42-AUDIO-HARD.md` is committed as written |
| 2. Google's and Amazon's own pages | `docs/day0/PQ-49-VENDOR-PAGES.md`: links, date read (2026-12-16), word-for-word quotes. Each quotation was searched for in the page as the server sent it, and all were found (one slip in my record was caught and fixed). **Finding: neither company's page settles zero retention for Claude Haiku 5.5 by name.** Google: Haiku without Anthropic's Cyber Verification Program is "not subject to 30-day abuse-monitoring logging", but Haiku 5.5 is logged up to 30 days when that program is on for it, which the site's owner cannot see; Google says it "doesn't define ZDR" for these models. Amazon: Bedrock does not share content with model providers; under its default mode it "may retain your inputs and outputs for abuse detection"; Haiku 5.5 is not named and nothing says which mode OpenRouter uses. Not read: the AWS security blog post (navigation only returned) and AWS's abuse-detection page |
| 3. Words in the code, only when `SPEC_ZDR` is on | `ZDR` in `src/app/wording.ts`; `src/app/zdrWords.ts` picks; used in `Spec.tsx`, `Add.tsx`, `privacy/page.tsx`. On: the note beside "Draft the spec", the consent sentence, lines 3 and 4 of "In short", the OpenRouter-account paragraph, the spec paragraph (and its follow-on dropped), and the new section "Who runs the model that drafts the spec" in place of "What Anthropic keeps". Off: the same objects as before. The pages follow the setting as built (`next.config.ts` passes `PINQUOTE_ZDR_WORDS`, by the same `specZdrIsOn` test the spec step's route now uses); the setting's own name never reaches what is served |
| 4. `SPEC_ZDR` set nowhere; words DRAFT | Done. `docs/WORDS-TO-APPROVE.md` rows 1 to 18, and README sentences R1 to R3 |

**Two changes from the private draft, for the reviewer:** (a) "endpoints it lists as having zero data retention" instead of "endpoints with zero data retention", because the companies' own pages do not confirm it; (b) the draft missed one sentence that would have become false, in the OpenRouter section ("this site asks for no Claude model through OpenRouter"); it is replaced. `private/PQ-43-privacy-words.md` is untouched.

## Pass bars

1. Off unchanged, on has no Anthropic-spec or 30-day sentence about the spec step, both companies named: **met** (`tests/zdrWords.test.ts`, 11 tests). The on-state words still contain "30 days" and "Anthropic" inside Google's quotations, which are quotations, not claims about this site.
2. Quotes word for word: **met for the record, partly for the live pages.** I searched every quotation in the pages on the day; the test holds the section's quotes (20 characters and longer) to the record. It cannot re-read the pages.
3. One definition of "on", name never served: **met** (bundle scan, 112 files, OK).
4. Not set anywhere, DRAFT rows: **met.**
5. README honest: **met.**
6. `npm run verify` **exit 0** (52 files, 663 tests, tsc, lint 0/0, build, bundle). `npm run e2e` **306 passed, 2 skipped, 0 failed** (7.7 minutes).

## Measured, cut, left for Deploy

- **Measured:** AI metrics: none run this round (the two live results are recorded, not new). User metrics: none.
- **Cut:** a browser test of the privacy page with the setting on. It would need a build made with `SPEC_ZDR` on, and the round forbids setting it; the on-state is tested on the words, and the build's reading of the flag is tested through `specZdrIsOn` and `next.config`'s value with the setting off only. **First build with it on is a check for the owner or reviewer.**
- **Left for Deploy:** the reviewer reads rows 1 to 18 and R1 to R3; then the owner sets `SPEC_ZDR=on` in Vercel and redeploys, reads the lists and pages again that day, and looks at `/privacy`, "Add calls" and "Draft the spec" on the live site. Monitoring: OpenRouter's activity page for the spec step's endpoint and cost. Feedback: the reviewer's changes to the words.

## Checker, live runs, new wording

Checker: ran; verdict NOT READY on three open items, all now closed (verify and e2e evidence above, this report, and `docs/HANDOFF.md`, which the owner asked for after the round started and which is pushed with the branch). It noted the two weak points above. Live AI runs: none. New wording: 18 DRAFT rows and README R1 to R3, as listed in `docs/WORDS-TO-APPROVE.md`.

## Closing lines

- **Out of scope:** switching `SPEC_ZDR` on; approving the words; reading the AWS blog and abuse-detection pages.
- **One failure that would surprise a junior engineer:** the words follow the setting as the site was **built**, while the route reads it at run time. On Vercel a changed setting applies only to a new deployment, so they agree, but a local run with the setting changed after the build would show old words and send through OpenRouter.
- **Did we solve the right problem?** The words say what the evidence supports, including that it is incomplete; switching on remains one setting and one reviewer's approval away.
