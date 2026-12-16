# PQ-42 report: real-world recordings, prepared not run

**Status:** DONE for what can be done without a paid call. Branch `overnight-1216`. No paid call, no `PINQUOTE_LIVE_GO`, no key read. The paid run is the owner's, in `docs/MORNING.md`.

## What exists now

| Piece | Where | Held by |
|---|---|---|
| The noise, in code of ours | `src/lib/audio/degrade.ts` | `tests/degrade.test.ts` (9 tests): same seed, same sound; noise at a requested signal-to-noise ratio within 1 dB; a phone line 20 dB down at 240 Hz and 3700 Hz; a quiet speaker within 0.5 dB; overlaps; resampling |
| The answer key | `fixtures/audio-hard/key.json` | `tests/hardSet.test.ts`: every turn marked; 6 key quotes in each of the 2 scripts; each found by the product's check in the customer's lines and in none of the interviewer's; script 1 is the site's sample script, held equal to `src/demo/sample.json` |
| The 12 recordings | `npm run recordings -- --hard` into `recordings/hard/` (git ignores it) | `tests/hardSet.test.ts`: 16 kHz mono 16-bit, 25 to 90 seconds (made: 34 to 44), the clear ones loud, each condition does what it says |
| The run | `npm run eval -- --audio-hard [--dry]` | `tests/hardEval.test.ts` (8 tests): the bars, the dry run, no send without the go |

The set: two invented calls (the site's sample script and one new one about bookings), each in six conditions: **clean-us, clean-uk, cafe** (the murmur of a room, 8 dB under the voices), **phone** (330 to 3000 Hz, hiss, soft limit), **crosstalk** (the interviewer starts 1.2 seconds early, every second turn), **quiet** (the customer 18 dB down, with room noise). 12 recordings, 8.1 minutes in all. Made in 81 seconds on this computer with the cached Kokoro model, no network.

## Pass bars, against what happened

The bars were written in `docs/rounds/PQ-42.md` before any code. Tonight's bars (preparation):

1. `degrade.ts` promises: **met** (9 tests). The phone line's pass band is 330 to 3000 Hz, not the 3400 of a real line: with a steep filter at 3400 there is not 20 dB less at 3600 Hz; I chose 3000 so the bar holds.
2. Answer key: **met.**
3. The 12 recordings: **met** (a test, skipped where the files are not made).
4. `--audio-hard --dry`: **met.** It prints the plan (12 recordings, 8.1 minutes, both candidates), "audio alone costs about $0.054 for both candidates", the limits (60 requests, $0.30), the live command, then walks 36 stand-in requests: worst case allowed for what was sent **$0.2054**, under the cap. Without the go it sends nothing. The earlier `--audio` run is unchanged (its tests pass).
5. `npm run verify` exit 0 (49 files, **624 tests**). `npm run e2e`: **306 passed, 2 skipped, 0 failed** (10.6 minutes, on its own port 3411), run on the tree as committed for this round, before PQ-43's code existed.

**One bar I changed while building, before any run** (it is marked in the round file): "key quote found" first said "exact words after normalising"; the product's check keeps punctuation, so a transcriber's comma would fail a true quote. It now compares the words, with capitals and punctuation set aside, and still requires the words whole and in a row.

## What I cannot tell you

- **I cannot listen.** The recordings are checked by measurement (length, loudness, the effect of each condition), not by ear. The first time anyone hears them is the owner, if he wants to: `recordings/hard/` on this computer. If one sounds wrong, the run's result for it would be wrong too.
- **Accents:** Kokoro's English voices are American and British, so that is the two accents asked for; there is no Indian, Irish or other English among them, and I did not use its other-language voices on English text.
- **The cafe is made from backwards computer speech and a few clicks,** not a real room; the phone line is a filter, not a real call; the crosstalk is two computer voices at once. The set tells the owner how the two candidates cope with these; it does not tell him how real people sound.
- **The live run's cost** is an upper bound (worst case $0.2054 for the 36 requests the dry run counted; the real cost is likely a fraction of that: the audio alone is $0.054). A live run that needs more than 36 requests (retries) can reach the 60-request limit or the $0.30 worst-case limit and then stops sending; those recordings show as "failed".
- **A dry run's PASS or FAIL means nothing:** the stand-in's words are made up, so it always FAILs.

## Measured

- **AI metrics:** none: no AI call. (The Kokoro model that made the voices is a local program, not a service.)
- **User metrics:** none yet. The live run is what measures speaker accuracy and key quotes found per condition.

## Cut, and why

- ffmpeg: not installed; the noise is made by `degrade.ts` instead (round file). If wanted: `brew install ffmpeg` (the owner's to type).
- Other accents, a real recording of people, real cafe noise: not free and not possible here.

## Left for Deploy

- **Feedback:** the owner's live run (MORNING.md) and his listening.
- **Monitoring:** none; the run prints its tokens, time and cost.
- **Improvement:** a result below a bar says where the product fails (for example speakers in crosstalk); what to do about it is for the next round.

## Checker, live runs, new wording

Checker: not run. Live AI runs: none. New wording on the site: none (the hard run's words are in scripts and tests, not on the site).

## Closing lines

- **Out of scope:** running it live; changing the product to do better on hard audio.
- **One failure that would surprise a junior engineer:** a bar written as "exact words" would have failed true quotes on commas; the product's own quote check keeps punctuation by design, so a measure of a transcriber has to set it aside.
- **Did we solve the right problem?** The problem is "do clear voices flatter us". The set can show that, in four ways of making a voice hard, by machine; it cannot show it for people.
