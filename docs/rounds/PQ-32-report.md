# PQ-32 report: a sample voice we may publish

**Status:** DONE, on 2026-12-15, except that the owner has not yet said the new recording sounds fine. Nothing merged, no pull request. It stopped on 2026-12-14 until the owner installed Kokoro.

## For the owner

Say whether the sample sounds fine. The builder played it once on the owner's Mac with `afplay` (2026-12-15). To hear it again: `npm run dev`, then http://localhost:3000/add, "See a sample recording". The reviewer merges after that.

## Parts

| Part | Done | Files changed | Note |
|---|---|---|---|
| Licence of the model and voices, in DECISIONS | yes | `docs/DECISIONS.md` | Apache-2.0; two CC BY training sets |
| `npm run recordings -- --sample` with Kokoro | yes | `scripts/makeRecordings.ts` | Run once on the owner's computer |
| Remake the sample | yes | `public/sample-recording.m4a` | 43 seconds, 216 KB, from the same `src/demo/sample.json` |
| Credits in the README | yes | `README.md` | The model's licence and the two training-data licences |
| Remove the "say" file | yes | branch history | In no commit of the branch; never on `main` |
| Listen check, browser tests | in part | | The speaker check passes with the new file; played once, and the owner's verdict is not in |

## The rewrite of the branch

On the owner's yes (2026-12-15), the four commits of `pq-31-upload-demo` were rewritten without `public/sample-recording.m4a` and force-pushed, and the new file came in a new commit. So the earlier commits of the branch hold no sample file, and their tests would fail if one of them were checked out. One commit id in the handoff was taken out, since it pointed at the old history.

**What the rewrite does not do:** GitHub can keep serving a commit that no branch holds to someone who has its full id, until it cleans up. Asking GitHub Support removes it sooner. A clone made before 2026-12-15 also still has the file.

## Checks

- `npm run verify`: exit 0; 579 tests in 44 files, build, and the scan of the built site (112 files).
- `npm run e2e`: exit 0; 182 passed, on a computer's and a phone's screen.
- The sound, read by code: 43.4 seconds, longest quiet stretch 1.3 seconds, 6 samples at full scale.

## Screenshots

`screenshots/pq-31/` (not committed), retaken by the browser tests.

## Checker

Not run: the round was pasted, not started with "next".

## Live runs

No AI call. The first run of the script downloaded the Kokoro model from Hugging Face.

## New wording (approved by the reviewer, not the owner)

Approved as written on 2026-12-15, at the owner's request. In the README, under "Credits":

1. The two voices in the sample recording on "Add calls" are computer voices, made with Kokoro-82M by hexgrad (Apache-2.0), run as its 8-bit ONNX copy.
2. Kokoro's model card names two sets of Creative Commons Attribution audio among its training data: Koniwa `tnc` (CC BY 3.0) and SIWIS (CC BY 4.0).

## Assumptions made

- Kokoro is run through `kokoro-js`: the project is in Node.
- The 8-bit model, which the library's own example uses.
- `af_heart` for the customer and `am_michael` for the interviewer: among the better graded English voices in the model's list.
- A side's sentences in a row are read as one, because the model card says it is weak on very short lines. The pauses change; the words do not.
- The credits are in the README only, not on the site.

## Questions

- For the reviewer: none.
- For the owner: the one at the top.

## The 4D lines

- **Measured:** AI metrics: none; the voices were not scored. Code checks: above. User metrics: none.
- **Cut, and why:** nothing.
- **Left for Deploy:** as PQ-31.

## Closing lines

- **Out of scope this round:** merging, deploying, the pull request.
- **One failure that would surprise a junior engineer:** deleting a file in a new commit leaves it in the public repository's history.
- **Did we solve the right problem?** The branch now carries a recording made with an Apache-licensed model. Whether it sounds good enough to show a visitor is for the owner to say.
