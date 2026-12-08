# Handoff

Where the project stands and what comes next. Updated by PQ-05, 2026-12-08.

## Now
- PQ-05 is built on branch `pq-05-severity` and waits for the reviewer. Its report is `docs/rounds/PQ-05-report.md`.
- The extraction prompt has a written rubric for kind and severity. Prompt hash `f875b9d90771`. No live run has been made with it.

## Next
1. The reviewer reads PQ-05 and merges it.
2. **The owner's live run**, on the merged `main`:
   ```
   git switch main && git pull --ff-only
   PINQUOTE_LIVE_GO=yes npm run day0
   ```
   13 calls on Groq's free plan, cost $0, up to about 13 minutes. It rewrites `docs/day0/DAY0-RESULTS.md`; run 2's version stays in git. If it stops early, the same command goes on where it stopped.
3. **PQ-05b** records the run's results against the bars (`docs/rounds/PQ-05.md`, part C; also at the head of the results file).

If a bar fails, nothing is tuned on the held-out calls: the reviewer decides the next step. The new look is PQ-06.
