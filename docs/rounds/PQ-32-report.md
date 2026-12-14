# PQ-32 report: a sample voice we may publish

**Status:** STOPPED. Kokoro is not installed on this computer, and the builder does not install packages (CLAUDE.md, rule 5). **Do not merge this branch yet:** the sample is still the macOS "say" recording.

## The one step for the owner

In the project folder:

```bash
npm install --prefix .cache/kokoro kokoro-js@1.2.1
```

It installs into `.cache/kokoro`, which git ignores, so `package.json` and the lock file do not change. Then the builder runs `npm run recordings -- --sample`, whose first run downloads the model from Hugging Face (8-bit, about 92 MB by its model card).

## Parts

| Part | Done | Files changed | Note |
|---|---|---|---|
| Licence of the model and voices, in DECISIONS | yes | `docs/DECISIONS.md` | Apache-2.0; two CC BY training sets to credit |
| `npm run recordings -- --sample` with Kokoro | written, **not run with Kokoro** | `scripts/makeRecordings.ts` | Without Kokoro it says so and changes nothing |
| Remake the sample | **no** | | Waits for the install |
| Credits in the README | **no** | | Written with the new file, so that the README does not claim it before it is so |
| Remove the "say" file | **no** | | It goes in the commit that brings the new one, so that the demo and its tests are never without a file |
| Listen check, browser tests | **no** | | |

## Checks

- `npm run verify`: exit 0; 579 tests in 44 files.
- `npm run recordings -- --sample` without Kokoro: exit 1, with the message; no file changed.
- `npm run e2e`: not run.

## Screenshots

None.

## Checker

Not run: the round was pasted, not started with "next".

## Live runs

None.

## New wording (DRAFT)

None.

## Assumptions made

- Kokoro is run through `kokoro-js`: the project is in Node, and the Python packages may not yet take Python 3.14 (not checked).
- The 8-bit model, which the library's own example uses.
- `af_heart` for the customer and `am_michael` for the interviewer: among the better graded English voices in the model's list.
- A side's sentences in a row are read as one, because the model card says it is weak on very short lines. The pauses change; the words do not.

## Questions

- For the reviewer: none.
- For the owner: the step above. After it, one more: the "say" recording stays in this branch's history. May the builder rewrite `pq-31-upload-demo` without it and force-push? No pull request is open for the branch. Without that, merge it as one squashed commit and delete the branch.

## The 4D lines

- **Measured:** nothing new.
- **Cut, and why:** nothing; the round is unfinished.
- **Left for Deploy:** as PQ-31.

## Closing lines

- **Out of scope this round:** merging, deploying, the pull request.
- **One failure that would surprise a junior engineer:** deleting a file in a new commit leaves it in the public repository's history.
- **Did we solve the right problem?** Not yet: the recording that may not be published is still the one in the branch.
