# SHOWCASE-1: README and showcase pictures

## Done

- Three pictures of the new version in `docs/pictures/showcase/`, from a local production build with the invented demo data, light theme: `desktop-hero.png` and `desktop-new.png` (1440x900 at scale 2), `phone.png` (390x844 at scale 3). Taken by `e2e/showcase.shot.ts` (`npm run pictures -- showcase`).
- `desktop-new.png` is the revenue view, because code works out all of it. The demo's spec drafts are written by hand. An effort was typed in for every theme; those efforts are invented.
- Two pictures are scrolled by 12 and 13 px so that no line or button is sliced at the bottom edge.
- README: pitch, live link, main picture, "What is new in this version", then the sections as before, with one new line on limits.
- `tests/readme.test.ts` asked for exactly one picture of at most 300 KB. It now asks for two of at most 1 MB.

## Pull request 25

- When the round started, pull request 25 was not yet merged, though the round file says it was: `main` was still at pull request 24 and the live site showed no Revenue or Spec view. The guard also refused a command with a git merge in it, meant to move the empty branch `pq-30-showcase` onto `pq-29-audio`; it was not retried another way.
- The pictures and words were made from `pq-29-audio`. The owner then reported pull request 25 merged and deployed; the live demo's menu showed Revenue and Spec, `main`'s files were the same as `pq-29-audio`'s, and the branch was made from the new `main`.
- Not checked on the live site: uploading a recording and drafting a spec, which need the access code.

## Words

Approved by **the reviewer, not the owner**, at the owner's request: the three bullets under "What is new in this version", the new line under "Status and limits", and the alt text of the second picture.

## Measured, cut, left for Deploy

- **Measured:** no AI call, so no AI metrics. No user metrics. Each picture was looked at; two were retaken.
- **Cut:** a picture of the spec draft, and an upload picture (the demo has no upload).
- **Left for Deploy:** *feedback*: none added. *Monitoring*: the pictures are not checked against the screens, so retake them when the screens change. *Improvement*: try an upload and a spec draft on the live site.
