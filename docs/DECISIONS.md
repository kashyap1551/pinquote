# Decisions

One dated line each, newest first.

- 2026-12-08: The reviewer closed PQ-00 and merged it (PR #1, `d71f7b7`). Its two questions are answered by the T5 and T4 lines below.
- 2026-12-08: T5 scores 2. The round file's "3" was the reviewer's arithmetic slip. The builder was right to keep the table and stop.
- 2026-12-08: T4's severity in the key becomes **blocker**, in C3 and in C6. The rubric says blocker means "stops their work or makes them consider leaving". In C3 L19, the customer will price up other software before the renewal. In C6 L37, the director wants quotes from two other vendors. Both customers are considering leaving. The rubric is the product's definition, so the key follows it. The reviewer decided this before any model answer exists: no live run has been made.
- 2026-12-08: The expected code ranking is now: T1 12; T2, T3 and T4 6 each; T8 4; T5 2; T6 2; T7 is praise, counted apart.
- 2026-12-08: The builder's six choices in PQ-00 are accepted: `day0` loads `.env.local` only for a live run; a speaker counts only if they speak at least twice; the "too short" drop reason; a problem with no severity weighs 1; the Day 0 scoring definitions; the $0 cost estimate on Groq's free plan.
- 2026-12-08: The reviewer read the eight calls and the key. The calls are invented, the planted findings sit on the lines the key names, and the traps work as meant. The live Day 0 run may go ahead once PQ-01 is merged.
- 2026-12-08: The reviewer adopts a round workflow based on ideas from PM Copilot (Product Faculty, Apache 2.0): a round skill, a read-only round-checker agent and a fixed report template. Pinquote is the pilot; the other projects follow only if it works here.
