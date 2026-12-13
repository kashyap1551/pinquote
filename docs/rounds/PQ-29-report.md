# PQ-29 report: upload a call recording, check the speakers

**Status:** DONE. Phase A, and Phase B run by the owner: both candidates pass both bars, US$0.0725. Recommended: Groq Whisper with Claude Haiku, the default. Nothing merged, no pull request.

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

**Recommendation: Groq Whisper with Claude Haiku**, which is already the default. Both pass, so the owner's rule prefers the zero-retention one unless it costs more than 5 times as much a minute. Voxtral costs 6.0 times as much (at least 5.7 allowing for the rounding of each logged cost).

**Its privacy, plainly:** not zero data retention. Groq says it keeps nothing by default and may log for up to 30 days; Anthropic may keep the text for up to 30 days, and longer in some cases.

**What the recommendation gives up:** zero data retention, and 5.8 points of speaker accuracy, which is sentences the visitor has to fix by hand. At these prices an hour of audio is about $0.06 against $0.37.

**How far to trust it:** one run, three recordings, two clear computer voices that never overlap. Groq's and Claude's costs are worked out from list prices, Voxtral's is OpenRouter's own figure. The ratio is close enough to 5 that a price change could turn the rule's answer.

The rule was added to PRD section 8 before any result was read (commit `2fd8642`).

## For the reviewer, before approving

1. **A recording's whole text goes to Anthropic, without zero data retention.** It is more than PQ-28's exception, which was a theme's quotes. The upload card and the privacy page say so.
2. **OpenRouter's zero data retention holds for this account.** `zdr: true` alone would still allow "Safety Retention" endpoints, and Google's endpoint for `gpt-oss-120b` is one. The reviewer checked on 2026-12-13 that "All other models" is "ZDR only", which excludes them. The privacy page and the README now say this, and that the setting does not reach requests sent straight to Anthropic. It rests on an account setting, not on code.
3. **A 25 MB file cannot be posted to this site's host.** Vercel refuses a request over 4.5 MB. The browser decodes the file and sends pieces of about two minutes. So the 25 MB and 60 minute limits are checked in the browser; the server holds its own limits on each piece and on the day's minutes.
4. **The second candidate is Voxtral Small (Mistral)**, because OpenRouter's Gemini audio models are all "Safety Retention".
5. **One approved paragraph changed:** "Before anything is sent, code in your browser removes…" is not true of sound. Rows 86 and 87, still waiting from PQ-28, are rewritten too.

## Not tested

- Neither model has heard a real call: no noise, accents or people talking over each other.
- The deployed site: the pieces are under Vercel's limit on paper only.
- mp3 in a browser. The test browser decoded webm and m4a in a one-off check (not kept); the kept test uses wav. Safari and Firefox not at all.
- Groq's free-plan limits: its page did not clearly show which plan its table is for.

## Parts

| Part | Done | Files changed | Note |
|---|---|---|---|
| 1. Upload behind the access code, consent, audio deleted | yes | `src/app/add/Recording.tsx`, `src/live/recording.ts`, `src/lib/audio/`, `src/app/api/transcribe/`, `limits.ts` | Never written to disk or storage, here or on the server |
| 2. Transcription step, two candidates | yes | `models.ts` (`TRANSCRIBERS`, `label`), `src/lib/ai/transcribe.ts`, `audioPrompts.ts`, `groq.ts`, `src/app/api/speakers/` | Default Groq + Haiku; `AI_PROVIDER` switches to Voxtral |
| 3. "Check the speakers", then the existing pipeline | yes | `Recording.tsx`, `Add.tsx` | Each sentence has a speaker; "Swap the two speakers"; the transcript then goes into a call as if pasted |
| 4. Test recordings | yes | `scripts/makeRecordings.ts`, `.gitignore` | Voices Daniel (interviewer) and Samantha (customer) |
| 5. Privacy, README, words | yes | `privacy/page.tsx`, `wording.ts`, `README.md`, `docs/WORDS-TO-APPROVE.md` | Groq's and OpenRouter's own words, read 2026-12-13; Anthropic's as quoted in PQ-28 |
| 6. Checks, push, report | yes | | |
| Phase B | yes, run by the owner | `src/lib/day0/audioEval.ts`, `docs/day0/PQ-29-AUDIO.md` | Results above |

## Going live, after the merge

1. In Vercel add `GROQ_API_KEY` (Production, **Sensitive**), then redeploy. `ANTHROPIC_API_KEY` is already in PQ-28's steps.
2. At openrouter.ai keep "All other models" on "ZDR only" (point 2 above). Nothing to change.
3. Optional, at console.groq.com: Settings, Data Controls, Zero Data Retention. The privacy page does not rely on it.

## Checks

- `npm run verify`: exit 0; 574 tests in 43 files, build, and the scan of the built site (111 files).
- `npm run e2e`: exit 0; 176 passed, on a computer's and a phone's screen.
- Both were run again after Phase B's privacy wording: verify exit 0 (574 tests), e2e exit 0 (176 passed).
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

## New wording (DRAFT)

In `docs/WORDS-TO-APPROVE.md`: rows 95 to 140 are new, and rows 86 and 87 are rewritten.

## Assumptions made

- A recording is at most 60 minutes, beside the 25 MB: about what fills the longest transcript the input gate takes.
- A day allows 15 minutes of audio for each run of `LIVE_DAILY_CAP` (300 minutes at 20); speaker marking is capped at `LIVE_DAILY_CAP` calls, counted apart. Both in each server's memory.
- Every file is turned into wav pieces in the browser, small ones too: one path, and both services take it.
- Choosing a file sends nothing; a button sends it. The consent box is per file.
- Speakers are marked sentence by sentence, so a turn holding two speakers can be fixed.
- The AI never rewrites the default path's words: it only says which sentence starts whose turn.
- `AI_PROVIDER`, the kill switch, moves recordings to Voxtral.
- The speaker screen is left without a warning if the visitor navigates away.

## Questions

- For the reviewer: none beyond the five points above.
- For the owner: none.

## The 4D lines

- **Measured:** AI metrics: the table above. Code checks: the tests below. User metrics: none.
- **Cut, and why:** nothing.
- **Left for Deploy:** *feedback:* nothing new; a wrong speaker is fixed on screen and not recorded. *Monitoring:* one log line for each piece and each marking, with model, time and cost; watch the Groq key. *Improvement:* real recordings with noise, accents and people talking over each other; the made ones are a floor only.

## Closing lines

- **Out of scope this round:** merging, deploying, the pull request, recording calls.
- **One failure that would surprise a junior engineer:** a 25 MB upload that works on their own computer and fails on Vercel with 413, before any code of ours runs.
- **Predicted against actual:** the round file predicted no number. The limit was $0.30, the dry run's worst case $0.13, the real cost $0.0725.
- **Did we solve the right problem?** A product manager with only a recording can now reach findings; on clear computer voices the words and speakers pass both bars, and whether they do on real calls is not known.
