# PQ-29: the two transcription candidates

Written by `npm run eval -- --audio` on 2026-12-13 22:06 UTC. Recordings made with macOS "say" from invented calls: clear computer voices, one at a time. They say nothing about noise, accents or people talking over each other.

| Candidate | Recording | Words | Word accuracy | Speakers right | Seconds | Cost, US$ |
|---|---|---|---|---|---|---|
| groq-haiku | C1 | 604 | 99.2% | 93.0% | 15 | 0.0038 |
| groq-haiku | C2 | 563 | 97.9% | 93.6% | 14 | 0.0034 |
| groq-haiku | C3 | 531 | 98.9% | 96.0% | 12 | 0.0031 |
| openrouter-voxtral | C1 | 604 | 99.0% | 100.0% | 21 | 0.0220 |
| openrouter-voxtral | C2 | 563 | 98.2% | 100.0% | 18 | 0.0207 |
| openrouter-voxtral | C3 | 531 | 99.2% | 100.0% | 18 | 0.0195 |

- PASS  groq-haiku: word accuracy 98.6% (bar 90.0%), speakers right 94.2% (bar 90.0%), $0.0103, 42 seconds, 3 of 3 recordings done
- PASS  openrouter-voxtral: word accuracy 98.8% (bar 90.0%), speakers right 100.0% (bar 90.0%), $0.0622, 57 seconds, 3 of 3 recordings done
- requests 15 of at most 45; tokens 7492 in, 10974 out (Whisper is billed by the second, not by token); time 99 seconds; cost as logged $0.0725 (worst case allowed for what was sent: $0.1314)
