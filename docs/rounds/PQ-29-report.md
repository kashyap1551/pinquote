# PQ-29 report: upload a call recording, check the speakers

**Status:** DONE. Phase A, and Phase B run by the owner: both candidates pass both bars, US$0.0725. The rule recommends Groq Whisper with Claude Haiku; **the owner overrode it and made Voxtral the default.** Nothing merged, no pull request.

## Phase B: the result

Run by the owner on 2026-12-13, on 3 recordings made with macOS "say" (10.2 minutes, 1,698 words). Full table: `docs/day0/PQ-29-AUDIO.md`.

| Measure | Bar | Groq Whisper + Claude Haiku | Voxtral Small (OpenRouter) |
|---|---|---|---|
| Word accuracy | at least 90% | **98.6%**, pass | **98.8%**, pass |
| Heard words given to the right speaker | at least 90% | **94.2%**, pass | **100.0%**, pass |
| Cost, the 3 recordings | under $0.30 for both together | $0.0103 | $0.0622 |
| Cost for a minute of audio | | $0.0010 | $0.0061 |
| Time, the 3 recordings | no bar | 42 seconds | 57 seconds |
| Zero data retention | | **No** | Yes |

**The rule's outcome: Groq Whisper with Claude Haiku is recommended.** Both pass, so the rule prefers the zero-retention one unless it costs more than 5 times as much a minute. Voxtral costs 6.0 times as much (at least 5.7 allowing for the rounding of each logged cost).

**The owner's decision, made after seeing the results: Voxtral is the default.** This is an owner override, not the rule's outcome. The owner's reasons: customer recordings are the most sensitive data Pinquote handles; Voxtral keeps no data (OpenRouter is set to ZDR only) and labelled every speaker right; the extra cost is about $0.30 per hour of audio ($0.37 against $0.06). The owner also notes that the 5x limit was set before real prices were known.

**Groq with Claude Haiku stays as the fallback**, by hand only: one line in `models.ts`. Nothing switches to it when Voxtral fails, since that would send a recording to services that keep data without the visitor having been told. It is not zero data retention: Groq may log for up to 30 days, and Anthropic may keep the text for up to 30 days, longer in some cases.

**How far to trust it:** one run, three recordings, two clear computer voices that never overlap. Groq's and Claude's costs are worked out from list prices, Voxtral's is OpenRouter's own figure. The ratio is close enough to 5 that a price change could turn the rule's answer.

**When the rule was written:** "the cheaper of those that pass" at 23:04:42, before the run; the results were written at 23:06:18; the privacy rule with the 5x limit at 23:07:20 (`2fd8642`), after the run had finished and before the builder read any result. Both give the same recommendation.

## For the reviewer, before approving

1. **The default is the owner's override** (above). With it, a recording goes to one service, with zero data retention, and nothing of it to Anthropic.
2. **OpenRouter's zero data retention holds for this account.** `zdr: true` alone would still allow "Safety Retention" endpoints, and Google's endpoint for `gpt-oss-120b` is one. The reviewer checked on 2026-12-13 that "All other models" is "ZDR only", which excludes them. The privacy page and the README now say this, and that the setting does not reach requests sent straight to Anthropic. It rests on an account setting, not on code.
3. **A 25 MB file cannot be posted to this site's host.** Vercel refuses a request over 4.5 MB. The browser decodes the file and sends pieces of about two minutes. So the 25 MB and 60 minute limits are checked in the browser; the server holds its own limits on each piece and on the day's minutes.
4. **The candidate on OpenRouter is Voxtral Small (Mistral)**, because OpenRouter's Gemini audio models are all "Safety Retention".
5. **One approved paragraph changed:** "Before anything is sent, code in your browser removes…" is not true of sound.

## Not tested

- Neither model has heard a real call: no noise, accents or people talking over each other.
- The deployed site: the pieces are under Vercel's limit on paper only.
- mp3 in a browser. The test browser decoded webm and m4a in a one-off check (not kept); the kept test uses wav. Safari and Firefox not at all.
- Groq's free-plan limits: its page did not clearly show which plan its table is for.

## Parts

| Part | Done | Files changed | Note |
|---|---|---|---|
| 1. Upload behind the access code, consent, audio deleted | yes | `src/app/add/Recording.tsx`, `src/live/recording.ts`, `src/lib/audio/`, `src/app/api/transcribe/`, `limits.ts` | Never written to disk or storage, here or on the server |
| 2. Transcription step, two candidates | yes | `models.ts` (`TRANSCRIBERS`, `label`), `src/lib/ai/transcribe.ts`, `audioPrompts.ts`, `groq.ts`, `src/app/api/speakers/` | Built with Groq + Haiku as the default, as the round said; the owner then made Voxtral the default |
| 3. "Check the speakers", then the existing pipeline | yes | `Recording.tsx`, `Add.tsx` | Each sentence has a speaker; "Swap the two speakers"; the transcript then goes into a call as if pasted |
| 4. Test recordings | yes | `scripts/makeRecordings.ts`, `.gitignore` | Voices Daniel (interviewer) and Samantha (customer) |
| 5. Privacy, README, words | yes | `privacy/page.tsx`, `wording.ts`, `README.md`, `docs/WORDS-TO-APPROVE.md` | Groq's and OpenRouter's own words, read 2026-12-13; Anthropic's as quoted in PQ-28 |
| 6. Checks, push, report | yes | | |
| Phase B | yes, run by the owner | `src/lib/day0/audioEval.ts`, `docs/day0/PQ-29-AUDIO.md` | Results above |

## Going live, after the merge

1. **No new setting in Vercel:** recordings use the OpenRouter key that is already there.
2. At openrouter.ai keep "All other models" on "ZDR only". Nothing to change.
3. Watch that key's credit limit: an hour of audio is about $0.37, and the daily cap allows 300 minutes (about $1.84) on each server.

## Checks

- `npm run verify`: exit 0; 574 tests in 43 files, build, and the scan of the built site (111 files).
- `npm run e2e`: exit 0; 176 passed, on a computer's and a phone's screen.
- Both were run again after Phase B's privacy wording: verify exit 0 (574 tests), e2e exit 0 (176 passed).
- And again with Voxtral as the default: verify exit 0 (576 tests), e2e exit 0 (176 passed). The browser test of a recording now walks the default; the fallback's path is covered by the unit tests.
- `npm run eval -- --audio --dry`: all 6 runs complete on made-up answers (so both bars read FAIL); without the go it sends nothing.
- No test calls the network or an AI.
- On the way: an earlier full browser run failed 11 (a second access code field on the page; and the theme-click test `docs/LIMITS.md` already lists as failing now and then), a later one failed 4 (the upload line was 24 px tall, under the 40 px minimum). Both faults of this round are fixed.

## Screenshots

`screenshots/pq-29/` (not committed): the upload card, "Check the speakers" and the filled call, on a computer and a phone, light and dark.

## Checker

Not run: the round was pasted, not started with "next", and no checker was asked for.

## Live runs

One, typed by the owner on 2026-12-13: `whisper-large-v3-turbo` (Groq) with `claude-haiku-5-5`, and `mistralai/voxtral-small-24b-2507` (OpenRouter). 15 requests of at most 45, 7,492 tokens in and 10,974 out (Whisper is billed by the second), 99 seconds, **US$0.0725** as logged. Prompt hashes are in the run's printed lines, which were not saved.

The builder's dry run and no-go run sent nothing. Public documentation pages and OpenRouter's public model lists were read; nothing of this project was sent to them.

## New wording (approved by the reviewer)

All 140 waiting rows, PQ-27's and PQ-28's included, were approved on 2026-12-13 by the reviewer, not the owner, at the owner's request. Their numbers below are the ones they had while waiting.

In `docs/WORDS-TO-APPROVE.md`: rows 95 to 140 are new. Rows 86 and 87, rewritten earlier in this round, are back to PQ-28's words.

## Assumptions made

- A recording is at most 60 minutes, beside the 25 MB: about what fills the longest transcript the input gate takes.
- A day allows 15 minutes of audio for each run of `LIVE_DAILY_CAP` (300 minutes at 20); speaker marking is capped at `LIVE_DAILY_CAP` calls, counted apart. Both in each server's memory.
- Every file is turned into wav pieces in the browser, small ones too: one path, and both services take it.
- Choosing a file sends nothing; a button sends it. The consent box is per file.
- Speakers are marked sentence by sentence, so a turn holding two speakers can be fixed.
- On the default path one model both writes the words and marks who spoke, and the visitor cannot hear the recording again to check the words. On the fallback, Claude never rewrites a word.
- "Groq + Haiku stays as the fallback" is read as changed to by hand, never automatic.
- `AI_PROVIDER`, the kill switch, keeps recordings on Voxtral whichever way is the default.
- The speaker screen is left without a warning if the visitor navigates away.

## Questions

- For the reviewer: none beyond the five points above.
- For the owner: none.

## The 4D lines

- **Measured:** AI metrics: the table above. Code checks: the tests below. User metrics: none.
- **Cut, and why:** nothing.
- **Left for Deploy:** *feedback:* nothing new; a wrong speaker is fixed on screen and not recorded. *Monitoring:* one log line for each piece and each marking, with model, time and cost; watch the OpenRouter key. *Improvement:* real recordings with noise, accents and people talking over each other; the made ones are a floor only.

## Closing lines

- **Out of scope this round:** merging, deploying, the pull request, recording calls.
- **One failure that would surprise a junior engineer:** a 25 MB upload that works on their own computer and fails on Vercel with 413, before any code of ours runs.
- **Predicted against actual:** the round file predicted no number. The limit was $0.30, the dry run's worst case $0.13, the real cost $0.0725.
- **Did we solve the right problem?** A product manager with only a recording can now reach findings; on clear computer voices the words and speakers pass both bars, and whether they do on real calls is not known.
