# PQ-05c — Finish PQ-05b with the reviewer's answers

Written by the reviewer, 2026-12-08. Stay on `pq-05b-set-b`. **No AI call.** No package installed. Never read `.env*`. Commit by named files, messages starting "PQ-05c". Push; do not merge.

**The prompt does not change.** Its hash stays `f875b9d90771`.

**Done when:** parts B to E of `docs/rounds/PQ-05b.md` are built and checked with the answers below; `npm run verify` and `npm run e2e` exit 0; GitHub's checks are green; the PQ-05b report is finished.

## Why

PQ-05b stopped, rightly, because the reviewer's set B key names three lines for three findings, where the key's schema allows two. That was the reviewer's mistake in writing the key, not a fault of the round. The token cap also needs a decision before a larger run.

## A. Records (one dated line each in `docs/DECISIONS.md`)

1. **The reviewer's mistake, recorded:** set B's key was written with three lines for three findings, beyond the schema's two. The key is kept as written, before any run.
2. **Answer 1, the line limit:** the schema allows **up to three** lines for a planted finding. The first twelve calls keep their one or two lines. Trimming the key instead would narrow what counts as found, after the fact.
3. **Answer 2, the token cap:** `TOKEN_CAP` goes from 90,000 to **110,000** for the run with set B. The planned worst case is 94,019; run 2 used 29,158; the free plan allows 200,000 a day. Cost stays $0.
4. **The builder's two readings are accepted:** a trap or the interviewer's suggestion taken as a finding fails set B's precision bar whatever the share; set B's bars are written at the head of the results by the code that writes the file.
5. **Set B's calls are 39 to 47 lines,** shorter than the first twelve's brief: accepted as written, since the input gate accepts them and length is not a scored rule.

## B. Build

Parts B to E of PQ-05b, unchanged, with the schema and the cap of records 2 and 3. Add a test that the schema refuses four lines, and one that the cap is 110,000.

## C. Report
Finish `docs/rounds/PQ-05b-report.md` (status DONE), with the dry run's output and the owner's two commands for the live run after the merge. Update `docs/HANDOFF.md`.
