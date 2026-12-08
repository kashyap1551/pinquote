# Handoff

Where the project stands and what comes next. Updated by PQ-05b, 2026-12-08.

## Now
- PQ-05 is merged (pull request #6).
- PQ-05b is **stopped** on branch `pq-05b-set-b`, after its records. Set B (four new held-out calls and their key) is committed, but nothing reads or scores it yet. Its report is `docs/rounds/PQ-05b-report.md`.
- The extraction prompt is unchanged, hash `f875b9d90771`. No live run has been made with it.

## Next
1. The reviewer decides two things: three planted lines in set B's key (the schema allows two), and the token cap (the larger run's planned worst case is over it).
2. The builder finishes PQ-05b.
3. The reviewer merges it.
4. **Then** the owner's live run. **Do not start it before:** it is meant to score set B too.

If a bar fails, nothing is tuned on the held-out calls: the reviewer decides the next step. The new look is PQ-06.
