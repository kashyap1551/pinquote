# Handoff

Refreshed 2026-12-28. Read `CLAUDE.md` first; "next" means the round skill.

## Branches
- `origin/main` is `ba0621f` (the local `main` is older): pull requests up to #37. The live site https://pinquote.vercel.app deploys `main` only.
- **`overnight-1225`**, pushed, made from `pq-57-hero`: PQ-57 to PQ-76. No pull request is opened. Nothing of it is on the live site.
- **`overnight-1227`**, pushed, made from `overnight-1225`: PQ-77 to PQ-84. No pull request is opened.
- **`week-1228`**, pushed, made from `overnight-1227`: PQ-85 to PQ-95. This is the newest work, and it holds the two branches above. No pull request is opened.

## Done in the night of 25 December
Pinquote is now for the owner or team lead of a small company. Each round has its report in `docs/rounds/`.
- PQ-58: reads 60 of 60 test files, in 12 layouts.
- PQ-59: the AI test. All four marks passed in all three final runs. The instructions are frozen under the hash 199999f37e88.
- PQ-60 to 62: the business report (`/example`, `/report`), the answer guide and the follow-up.
- PQ-63: recordings in a report, .mp4 and .mov, up to 800 MB.
- PQ-64: a try without a code. Built, and **switched off**.
- PQ-65: the new home page and these documents.

## Done in the night of 26 December
No paid call. The AI's instructions (hash 199999f37e88) and the models are unchanged.
- PQ-66: a fairer report. A habit of almost only one person is no longer a problem of the business. The saved answers, scored again: 10, 9, 10 problems found (9, 9, 9 before).
- PQ-67: files as they come: WhatsApp (.txt, .zip), meeting programs, emails, tables. The team is a list. Help on where to find conversations.
- PQ-68: a test on four companies it has never seen. Its marks are fixed. **Prepared, not run.** Don't open `private/companies/`: only the scripts read it.
- PQ-69: three invented owners walk from the home page to the report (`e2e/walk.e2e.ts`, `docs/walk/PQ-69.md`), and ten fixes.
- PQ-70: these documents, the pictures, and a strict reading of the whole branch: 14 findings, 12 corrected (`docs/rounds/PQ-70-report.md`).

## Done on the evening of 26 December
No paid call. The AI's instructions (hash 199999f37e88) and the models are unchanged.
- PQ-71: **not possible yet.** It takes in the result of the paid test of PQ-68, and `docs/day0/PQ-68-COMPANIES.md` isn't there. Do it as soon as it is: every mark passed or failed, with causes, then only general corrections.
- PQ-72: the same chat saved again is one conversation that grows. Only its new messages are read.
- PQ-73: "Save a copy" and "Open a copy": the report as one file for another device (`src/live/copy.ts`).
- PQ-74: `docs/OPERATE.md`, two new log lines, and a test with three owners, prepared in `private/PQ-74-user-test/`.
- PQ-75: papers for an interview, in `private/`.
- PQ-76: a strict reading of the whole branch, files made to do harm (`tests/hostile.test.ts`), and the list for the day of the merge in `docs/DEPLOY.md`.

The first version for product managers is still at `/demo` and `/add`. New there: recordings may be .mp4 or .mov and up to 800 MB.

## Done in the night of 27 December
No paid call. The AI's instructions (hash 199999f37e88) and the models are unchanged. No package installed.
- PQ-77: the complete checks, and the scorecard with the numbers before (`docs/SCORECARD.md`).
- PQ-78 and 79: six invented people walk through it (`e2e/night.shot.ts`, `fixtures/night/`), and 38 ways to break it (`e2e/night-break.shot.ts`). The list: `docs/rounds/PQ-78-issues.md`.
- PQ-80: what people take for granted in three products of this kind (`docs/COMPARED.md`).
- PQ-81: repairs. PQ-82: saved emails (.eml). PQ-83: the second walk, eight people, and its repairs. PQ-84: these documents.

## Done in the night of 27 to 28 December
No paid call. The AI's instructions (hash 199999f37e88) and the models are unchanged. No package installed. Each round's bars and results are in `docs/rounds/`.
- PQ-85: the owner of a shop can say so on the team list and read their own points (`canOpen` in `src/lib/business/report.ts`, `tests/owner.test.ts`). Rule 15 changed by the owner for this one case.
- PQ-86: ticket files of Zendesk, Freshdesk, Intercom, HubSpot and Gorgias, and help-desk tables (`src/lib/transcript/desk.ts` and `table.ts`, `fixtures/desk/`). **No file from a real account has been read.**
- PQ-87: three invented owners walk through it (`e2e/week.shot.ts`, `fixtures/week/`), judged from pictures by a helper, and the repairs.

## Done on the morning of 28 December
No paid call. The AI's instructions (hash 199999f37e88) and the models are unchanged. No package installed. The parts were chosen by the reviewer (an AI), not by the owner.
- PQ-88: labels that say what to do, a chat without a name shows its file, how to mark a lost sale, and one question before the owner's points open.
- PQ-89: a finished example of a help desk report at `/example/shop` (`fixtures/desk/shop.jsonl`, `src/demo/shop.ts`). The AI's answers are written by hand.
- PQ-90: how many tickets were found, how many are read and which days they cover, before the button and beside the counts.
- PQ-91: damaged and huge help desk files (`tests/breaking.test.ts`), and two more invented owners (`e2e/owners.shot.ts`).

## Done on the evening of 28 December
No paid call. The AI's instructions (hash 199999f37e88) and the models are unchanged. No package installed. The parts were chosen by the reviewer (an AI), not by the owner.
- PQ-92: when the list of 60 tickets is full and a newer file comes in, the page offers the newer ones instead, and can take them back (`src/live/business.ts`).
- PQ-93: the owner's ten minutes to try a real help desk export: `private/REAL-TRY.html` (Freshdesk). Not tried yet.
- PQ-94: the smaller things left after PQ-91, and what two AI helpers, playing strangers, did not understand on `/example/shop`.
- PQ-95: one page for the merge question: `private/LOOK-1229.html`.

## Waiting for the owner
- Ten minutes with a real help desk trial account: `private/REAL-TRY.html`.
- The paid run of PQ-68: `PINQUOTE_NIGHT_USD=1 npm run eval -- --companies`. It should cost about $0.28 and stops before $0.95. Look first with `npm run eval -- --companies --dry`, which is free.
- Rule 6 in `CLAUDE.md` asks for `PINQUOTE_LIVE_GO=yes` for every paid run. The night tests (PQ-59, 63, 68) ask for `PINQUOTE_NIGHT_USD` only, as the plans said. The owner decides which is right.
- The 75% rule for one person (`CLAUDE.md`, rule 15) was decided by the reviewer and waits for the owner's look.
- Read the words marked DRAFT: `docs/WORDS-TO-APPROVE.md`, `private/PRD-2.md` and `private/PRIVACY-OPEN-TRY.md`.
- Say yes or no to the merge: `private/LOOK-1229.html`. How: `docs/DEPLOY.md`, "The day the business report goes live". The live site then sends conversations to Anthropic for the business report, which is not zero data retention. The page says so.
- Decide `AI_DAILY_CALL_CAP`. The 200 calls a day allow about 3 full reports.
- `OPEN_TRY` stays off until the counts have a shared store (`docs/rounds/PQ-64-report.md`).
- `SPEC_ZDR` stays off until the PQ-49 words are approved.
- The newest proposals: `private/PROPOSALS-1229.md`.
- Ask three owners: `private/PQ-74-user-test/`. The older test in `private/PQ-45-user-test/` is about the first version and has no results.

## Standing rules
1. No paid or AI call without the owner's go word; never set `PINQUOTE_LIVE_GO` or `PINQUOTE_NIGHT_USD`; never handle the access code. Tests never call the network.
2. Never read, print or copy `.env*` or keys.
3. Commit email `257561071+kashyap1551@users.noreply.github.com`; message starts with the round id.
4. Visitor words stay DRAFT until approved; drafts wait in `private/`.
5. Never merge, never push to `main`, never install a package (name the command), never edit `.claude/`. After a refusal, ask.
6. Public repo: invented data only. Quotes found by code; counts by code. Nobody on the team is named, ranked or scored.
7. Commit only when `npm run verify` ends with exit code 0. Don't pipe it: the pipe hides the code. Browser tests in about 10 minutes: after a build, four times side by side, `PINQUOTE_E2E_BUILT=yes PINQUOTE_E2E_PORT=343x npx playwright test --shard=x/4`. Eight at once overload the computer.
8. Don't open the planted answers in `private/rotaplum/answers/`. Only the scoring code reads them.

## Next round
None written. Wait for the owner or reviewer.
