# PQ-49: the two live checks of 16 December 2026

Both were typed by the owner (`PINQUOTE_LIVE_GO=yes`), not by the builder. The builder records them here from the owner's round message of 2026-12-16 and, for the first, from the file the run wrote.

## PQ-42: the two transcription candidates on 12 hard recordings: Voxtral passed

Run: `npm run eval -- --audio-hard`, 2026-12-16 15:10 UTC. The run's own file is [PQ-42-AUDIO-HARD.md](PQ-42-AUDIO-HARD.md), as it was written.

- **What it is:** two invented calls (S1, S2), each read by two computer voices (American and British, Kokoro) and each made harder by code of ours, giving 12 recordings: clean in two voices, then a cafe, a phone line, crosstalk and a quiet customer. **Computer voices with added noise. Not real calls**, not real people, not real rooms, not other accents.
- **Voxtral Small through OpenRouter (`openrouter-voxtral`): PASS.** All 12 done. Speakers right **100.0%** (bar 85.0%); key quotes found **100.0%** (bar 75.0%); word accuracy 100.0% on every recording; $0.0496 and 72 seconds.
- **Groq with Claude Haiku (`groq-haiku`, the fallback): FAIL.** The 12 together: speakers right 97.3% (bar 85.0%), key quotes found 80.6% (bar 75.0%). It fails on the clean recordings' own bars, as the run's file lists them: clean-us (quotes 83.3%, bar 90.0%) and clean-uk (speakers 87.6%, bar 90.0%; quotes 75.0%, bar 90.0%). $0.0070. It stays a fallback, not in use.
- **Whole run:** 38 requests (at most 60), 12,699 tokens in and 5,717 out, 121 seconds, **$0.0566** as logged (the worst case allowed for what was sent: $0.2064).
- **What it does not show:** that Voxtral works on real calls. It is harder than the clean sample recording but still synthetic. The README says so.

## PQ-43: a spec draft through OpenRouter's zero-data-retention endpoints, live

Run: `PINQUOTE_LIVE_GO=yes npm run eval -- --spec-zdr`, 2026-12-16 (the owner's). Per the owner: **the spec was drafted through OpenRouter and answered by Google, for $0.0013.** The run's printed output is not in the repository; its figures are the owner's, and the check's limits are in `src/lib/day0/specZdrCheck.ts` (at most 6 requests and $0.05).

- **Which company answered:** Google (Vertex AI), one of the two endpoints OpenRouter's list names for Claude Haiku 5.5.
- **What the reviewer confirmed on 2026-12-16:** OpenRouter's list of zero-data-retention endpoints names Claude Haiku 5.5 from Google (`google-vertex/global`) and Amazon Bedrock. The builder read the same list at the same time (`GET https://openrouter.ai/api/v1/endpoints/zdr`, 1,134 endpoints that day; the two Haiku 5.5 entries have `safety_retention: false`).
- **What it does not show:** that Google keeps nothing. That is OpenRouter's claim about the endpoint. Google's own pages are quoted in [PQ-49-VENDOR-PAGES.md](PQ-49-VENDOR-PAGES.md); they do not settle it for Claude Haiku 5.5 by name.
- **State of the switch:** `SPEC_ZDR` is off and was not set anywhere by this round. The words for when it is on are in the code and DRAFT (docs/WORDS-TO-APPROVE.md, rows 1 to 18).
