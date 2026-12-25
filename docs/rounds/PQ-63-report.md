# PQ-63 report: recordings

**Status:** DONE. Phones, Firefox, the Safari app and a real call were not tried.

## Parts
| Part | Done | Files | Note |
|---|---|---|---|
| 1 `.mp4` and `.mov` | yes | `src/lib/live/limits.ts`, `src/live/recording.ts` | WebKit refuses a `.mov`'s label but reads its sound: the label is changed in memory and it is tried once more |
| 2 the size limit | yes | the same | 25 MB became 800 MB: an hour of plain stereo WAV is 635 MB. 60 minutes stays |
| 3 type, our side, result | yes | `src/live/files.ts`, `src/app/report/Own.tsx`, `Files.tsx` | also asks which of our people it is, because the one-person rule needs it |
| 4 eight recordings | yes | `src/lib/day0/nightRecordings.ts` | run once, $0.0883 |

## Checks
Verify and the browser tests: see the report of PQ-65, whose commit holds the corrections of this round.

**Memory for a 60-minute stereo recording,** on this Mac. The large mp4 files were an ordinary sound file filled up with empty bytes, not real video.

| File | Browser | Seconds to read | Highest memory |
|---|---|---|---|
| m4a, 56 MB | Chromium | 10.7 | about 4.4 GB |
| mov | Chromium | 13.7 | 3.7 GB |
| mp4, 300 to 800 MB | Chromium | 10.5 to 12.4 | 4.6 to 5.2 GB |
| m4a and mp4, up to 800 MB | WebKit | 3.2 to 6.4 | 300 to 970 MB |

Google Chrome read short wav, m4a and mov files. WebKit read a real 20-second `.mov`.

**Eight recordings,** read by the voices of this Mac, 14.5 minutes in all:

| Recording | Sound | Words right | Speakers right |
|---|---|---|---|
| 01 | clear | 98.0% | 100% |
| 02 | clear | 95.5% | 100% |
| 04 | noisy | 90.2% | 100% |
| 05 | clear | 96.5% | 100% |
| 07 | clear, two customers | 97.2% | **74.8%** |
| 09 | phone line | 93.5% | 100% |
| 11 | noisy | 96.5% | 100% |
| 12 | phone line | 96.0% | 99.6% |
| all | | 95.5% | 97.0% |

Each took 19 to 33 seconds.

## Screenshots
None.

## Checker
NOT READY, with five faults here. All are corrected:
1. Two sentences were untrue once a recording could be added to a report: "Nothing is sent until you press the button at the end" and "The report does not go through OpenRouter".
2. A transcript that was paid for could be lost: with a full list, with words that can't be used, or when a report was finished meanwhile. Now it stays on the screen with the reason, its text can be saved, a full list is said before the upload, and nothing can be read while a recording is being transcribed.
3. "Delete everything" did not stop a running transcription. Now it does.
4. The $0.50 held for each run and not for all runs together. Now it holds for all.
5. The browser tests did not blank `OPEN_TRY`.

## Live runs
One, $0.0883 of the night's money. The answers are saved.

## New wording (DRAFT)
The rows of PQ-63 in `docs/WORDS-TO-APPROVE.md`.

## Assumptions made
- 800 MB is a limit on the file only. What is sent is the sound, in small pieces.
- A speaker named by a label such as "Speaker 2" gives no customer name any more, also in text files: the name is asked for.

## Questions
None.

## The 4D lines
- **Measured:** the tables above, AI metrics on computer voices. No user metric.
- **Cut, and why:** reading a file in parts to save memory, because browsers have no simple way to do it without a package.
- **Left for Deploy:** a real call, a phone, and which files fail for people.

## Closing lines
- **Out of scope this round:** more than two sides in one recording.
- **One failure that would surprise a junior engineer:** a 56 MB file needs over 4 GB for a moment, because the browser unpacks the whole hour at full quality first.
- **Predicted against actual:** the dry run named 10 requests; there were 10.
- **Did we solve the right problem?** Partly. Many small companies record calls on a phone, and that is what was not tried.
