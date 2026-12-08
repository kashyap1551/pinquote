# Autopilot: how rounds run with the least owner time (Pinquote)

Written by the reviewer, 2026-12-06, on the owner's request: build fast, few interruptions, no cut in quality or testing.

## The loop
1. The reviewer writes round files into `docs/rounds/` (PQ-00, PQ-01, ...).
2. The owner types one word to the builder: **next**.
3. The builder runs the round with the round skill, alone, start to finish.
4. The builder pushes the branch and writes the round report. The reviewer opens the pull request (`gh` is not installed).
5. The owner tells the reviewer "done" (or the reviewer checks). The reviewer reads the report, the diff and the checks, does the live check in the browser, merges, and writes the next round.

The owner no longer copies transcripts. The round report in the repository replaces them.

The builder's steps and stop rules are in `.claude/skills/round/SKILL.md`.

## Never
- read, print or copy `.env*` files or any key
- push to `main` (the one exception is the first commit in PQ-00), force-push, or rewrite history
- merge a pull request
- call the network or the AI in unit or end-to-end tests
- spend money, or make live AI calls outside the `day0` and `eval` scripts, and only when the owner types them
- commit real personal data, full copies of other companies' web pages, or raw run data (keep it under gitignored folders)
- use any email in commits except 257561071+kashyap1551@users.noreply.github.com
