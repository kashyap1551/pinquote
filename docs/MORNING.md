# Morning, 16 December

One pull request, `overnight-1216` into `main`. I merged nothing, ran no paid call and read no key.

## Done
- **PQ-41** the rest of the walk (issues 6 to 9 fixed).
- **PQ-42** 12 harder recordings made, run prepared, not run.
- **PQ-43** a setting, `SPEC_ZDR`, sends spec drafts through zero-retention endpoints at the same price. Off, and the site's words unchanged.
- **PQ-44** numbers traced: one README sentence was stale, fixed.
- **PQ-45** test kit for 5 product managers, in `private/PQ-45-user-test/`.
- **PQ-46** 3 runs of every suite all green (652 tests; 306 browser tests, 74 accessibility scans, 29 README links). No flaky test found.

## Failed
Nothing failed. Not done: running anything paid, and your words (they wait for you).

## What you do
1. `cd ~/Desktop/pinquote && git fetch && git checkout overnight-1216`
2. Recordings: `npm run recordings -- --hard`, then `npm run eval -- --audio-hard --dry` (sends nothing), then the paid run you type yourself: `PINQUOTE_LIVE_GO=yes npm run eval -- --audio-hard` (at most $0.30). Result: `docs/day0/PQ-42-AUDIO-HARD.md`.
3. Zero retention: `npm run eval -- --spec-zdr --dry`, then `PINQUOTE_LIVE_GO=yes npm run eval -- --spec-zdr` (at most $0.05).
4. **Do not set `SPEC_ZDR` on the live site** until you approve new privacy words (draft: `private/PQ-43-privacy-words.md`).
5. Words: the reviewer approved the seven PQ-41 rows and the README diagram words, at your request (`docs/DECISIONS.md`, 16 December). You have not seen them; read them if you wish. The privacy words for `SPEC_ZDR` are not approved.
6. Read `docs/rounds/PQ-44-report.md` (three points on your case study) and the kit in `private/PQ-45-user-test/`.
7. The pull request is not opened: `gh` is not installed here and I may not install it. Open it at https://github.com/kashyap1551/pinquote/pull/new/overnight-1216 with the text in `private/PR-overnight-1216.md`; review it, merge it, or tell me what to change.
