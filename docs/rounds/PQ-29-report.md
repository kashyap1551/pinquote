# PQ-29 report: upload a call recording, check the speakers

**Status:** Phase A DONE. Phase B waits for "go PQ-29-B". No paid call was made. Nothing merged, no pull request.

## Phase B: the command

Typed by the owner, on branch `pq-29-audio`, with `GROQ_API_KEY`, `ANTHROPIC_API_KEY` and `OPENROUTER_API_KEY` in `.env.local`:

```
PINQUOTE_LIVE_GO=yes npm run eval -- --audio
```

- The 3 recordings are already made on this computer, in `recordings/` (10.2 minutes; calls C1, C2, C3). If they are gone: `npm run recordings`, which sends nothing.
- Both candidates run on all 3, through the product's own routes: word accuracy against the call's transcript, the share of heard words given to the right speaker, seconds and cost.
- Where a request leaves, code refuses anything that could take the run past $0.30, any other address, and more than 45 requests. The dry run's worst case for its requests is $0.13.
- Bars (PRD section 8, written before any run): word accuracy at least 90%, speakers at least 90%.
- It writes `docs/day0/PQ-29-AUDIO.md`.

## For the reviewer, before approving

1. **A recording's whole text goes to Anthropic, without zero data retention.** The round asks for Groq with Claude Haiku as the default. It is more than PQ-28's exception, which was a theme's quotes. The upload card and the privacy page say so.
2. **The site's "zero data retention" for OpenRouter is weaker than it reads.** OpenRouter's `zdr: true` also allows "Safety Retention" endpoints, which may keep any request to prevent abuse, unless the account is set to "ZDR only". Google's endpoint for `gpt-oss-120b` is one (OpenRouter's list, 2026-12-13). This was so before this round. The privacy page and the README now quote it; the consent sentence and the routing are unchanged. **The fix for the owner:** at openrouter.ai, in the privacy settings, choose "ZDR only". I cannot see which is set now.
3. **A 25 MB file cannot be posted to this site's host.** Vercel refuses a request over 4.5 MB. The browser decodes the file and sends pieces of about two minutes. So the 25 MB and 60 minute limits are checked in the browser; the server holds its own limits on each piece and on the day's minutes.
4. **The second candidate is Voxtral Small (Mistral)**, because OpenRouter's Gemini audio models are all "Safety Retention".
5. **One approved paragraph changed:** "Before anything is sent, code in your browser removes…" is not true of sound. Rows 86 and 87, still waiting from PQ-28, are rewritten too.

## Not tested

- Neither transcription model has heard a recording. All tests use stand-ins.
- The deployed site: the pieces are under Vercel's limit on paper only.
- mp3 in a browser. The test browser decoded webm and m4a in a one-off check (not kept); the kept test uses wav. Safari and Firefox not at all.
- Voxtral's price: OpenRouter lists `audio: 0.0001`, which I read as dollars for a second of sound. If that is wrong the $0.30 guard's estimate is wrong for that candidate; the key's credit limit still holds.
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
| Phase B | not started | `src/lib/day0/audioEval.ts`, `scripts/eval.ts` | The runner is ready and dry-run |

## Going live, after the merge

1. In Vercel add `GROQ_API_KEY` (Production, **Sensitive**), then redeploy. `ANTHROPIC_API_KEY` is already in PQ-28's steps.
2. At openrouter.ai choose "ZDR only" (point 2 above).
3. Optional, at console.groq.com: Settings, Data Controls, Zero Data Retention. The privacy page does not rely on it.

## Checks

- `npm run verify`: exit 0; 574 tests in 43 files, build, and the scan of the built site (111 files).
- `npm run e2e`: exit 0; 176 passed, on a computer's and a phone's screen.
- `npm run eval -- --audio --dry`: all 6 runs complete on made-up answers (so both bars read FAIL); without the go it sends nothing.
- No test calls the network or an AI.
- On the way: an earlier full browser run failed 11 (a second access code field on the page; and the theme-click test `docs/LIMITS.md` already lists as failing now and then), a later one failed 4 (the upload line was 24 px tall, under the 40 px minimum). Both faults of this round are fixed.

## Screenshots

`screenshots/pq-29/` (not committed): the upload card, "Check the speakers" and the filled call, on a computer and a phone, light and dark.

## Checker

Not run: the round was pasted, not started with "next", and no checker was asked for.

## Live runs

None. The dry run and the no-go run sent nothing. Public documentation pages and OpenRouter's public model lists were read; nothing of this project was sent to them.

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
- For the owner: after the merge, the OpenRouter privacy setting (point 2).

## The 4D lines

- **Measured:** AI metrics: none yet; Phase B measures word accuracy, speakers, cost and time. Code checks: the tests below. User metrics: none.
- **Cut, and why:** nothing.
- **Left for Deploy:** *feedback:* nothing new; a wrong speaker is fixed on screen and not recorded. *Monitoring:* one log line for each piece and each marking, with model, time and cost; watch the Groq key. *Improvement:* real recordings with noise, accents and people talking over each other; the made ones are a floor only.

## Closing lines

- **Out of scope this round:** merging, deploying, the pull request, recording calls.
- **One failure that would surprise a junior engineer:** a 25 MB upload that works on their own computer and fails on Vercel with 413, before any code of ours runs.
- **Predicted against actual:** the round file predicted no number. The limit is $0.30; the dry run's worst case is $0.13.
- **Did we solve the right problem?** A product manager with only a recording can now reach findings; whether the words and speakers are good enough to trust is what Phase B and real recordings have to show.
