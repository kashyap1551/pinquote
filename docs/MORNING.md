# Morning (written overnight, 16 December)

Work in progress: this file is rewritten at the end of the night.

## PQ-42, the hard recordings: your steps

1. Open Terminal and go to the folder: `cd ~/Desktop/pinquote`
2. Switch to the night's branch: `git fetch && git checkout overnight-1216`
3. Make the recordings (free, no network, about a minute and a half): `npm run recordings -- --hard`
4. Rehearse (sends nothing): `npm run eval -- --audio-hard --dry`. It shows the cost and the limits: at most 60 requests and $0.30.
5. The paid run: `PINQUOTE_LIVE_GO=yes npm run eval -- --audio-hard`. You type this yourself. It reads your keys from your own settings file (`.env.local`); you type no key or code.
6. Read the PASS or FAIL lines. The result is also written to `docs/day0/PQ-42-AUDIO-HARD.md`.
