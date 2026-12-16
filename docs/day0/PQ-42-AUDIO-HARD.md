# PQ-42: the two transcription candidates on the hard recordings

Written by `npm run eval -- --audio-hard` on 2026-12-16 15:10 UTC. Two invented calls read by Kokoro voices (American and British) and made hard by code of ours: a cafe, a phone line, crosstalk, a quiet customer. Bars: docs/rounds/PQ-42.md. They say little about real people's voices, other accents, or real rooms.

| Candidate | Recording | Words | Word accuracy | Speakers right | Key quotes found | Seconds | Cost, US$ |
|---|---|---|---|---|---|---|---|
| groq-haiku | S1-clean-us | 103 | 100.0% | 100.0% | 6 of 6 | 4 | 0.0007 |
| groq-haiku | S1-clean-uk | 103 | 100.0% | 88.3% | 5 of 6 | 4 | 0.0006 |
| groq-haiku | S1-cafe | 103 | 100.0% | 100.0% | 6 of 6 | 3 | 0.0006 |
| groq-haiku | S1-phone | 103 | 100.0% | 100.0% | 6 of 6 | 3 | 0.0006 |
| groq-haiku | S1-crosstalk | 103 | 100.0% | 100.0% | 6 of 6 | 2 | 0.0005 |
| groq-haiku | S1-quiet | 103 | 100.0% | 100.0% | 6 of 6 | 2 | 0.0006 |
| groq-haiku | S2-clean-us | 98 | 98.0% | 100.0% | 4 of 6 | 2 | 0.0006 |
| groq-haiku | S2-clean-uk | 98 | 96.9% | 86.7% | 4 of 6 | 3 | 0.0005 |
| groq-haiku | S2-cafe | 98 | 98.0% | 100.0% | 4 of 6 | 3 | 0.0006 |
| groq-haiku | S2-phone | 98 | 98.0% | 100.0% | 4 of 6 | 2 | 0.0006 |
| groq-haiku | S2-crosstalk | 98 | 96.9% | 91.8% | 3 of 6 | 10 | 0.0005 |
| groq-haiku | S2-quiet | 98 | 96.9% | 100.0% | 4 of 6 | 12 | 0.0006 |
| openrouter-voxtral | S1-clean-us | 103 | 100.0% | 100.0% | 6 of 6 | 6 | 0.0044 |
| openrouter-voxtral | S1-clean-uk | 103 | 100.0% | 100.0% | 6 of 6 | 6 | 0.0044 |
| openrouter-voxtral | S1-cafe | 103 | 100.0% | 100.0% | 6 of 6 | 5 | 0.0044 |
| openrouter-voxtral | S1-phone | 103 | 100.0% | 100.0% | 6 of 6 | 5 | 0.0044 |
| openrouter-voxtral | S1-crosstalk | 103 | 100.0% | 100.0% | 6 of 6 | 4 | 0.0036 |
| openrouter-voxtral | S1-quiet | 103 | 100.0% | 100.0% | 6 of 6 | 4 | 0.0044 |
| openrouter-voxtral | S2-clean-us | 98 | 100.0% | 100.0% | 6 of 6 | 5 | 0.0041 |
| openrouter-voxtral | S2-clean-uk | 98 | 100.0% | 100.0% | 6 of 6 | 22 | 0.0041 |
| openrouter-voxtral | S2-cafe | 98 | 100.0% | 100.0% | 6 of 6 | 4 | 0.0041 |
| openrouter-voxtral | S2-phone | 98 | 100.0% | 100.0% | 6 of 6 | 4 | 0.0041 |
| openrouter-voxtral | S2-crosstalk | 98 | 100.0% | 100.0% | 6 of 6 | 4 | 0.0035 |
| openrouter-voxtral | S2-quiet | 98 | 100.0% | 100.0% | 6 of 6 | 4 | 0.0041 |

- FAIL  groq-haiku: 12 of 12 recordings done; the 12 together: speakers right 97.3% (bar 85.0%), key quotes found 80.6% (bar 75.0%); $0.0070, 50 seconds; below: clean-us (quotes 83.3%, bar 90.0%), clean-uk (speakers 87.6%, bar 90.0%; quotes 75.0%, bar 90.0%)
- PASS  openrouter-voxtral: 12 of 12 recordings done; the 12 together: speakers right 100.0% (bar 85.0%), key quotes found 100.0% (bar 75.0%); $0.0496, 72 seconds
- requests 38 of at most 60; tokens 12699 in, 5717 out (Whisper is billed by the second, not by token); time 121 seconds; cost as logged $0.0566 (worst case allowed for what was sent: $0.2064)
