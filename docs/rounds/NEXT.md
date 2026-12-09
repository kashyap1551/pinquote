# Next rounds, in order

1. `docs/rounds/PQ-13.md`. Skip it if `docs/rounds/PQ-13-report.md` exists.
2. `docs/rounds/PQ-14.md`. Skip it if `docs/rounds/PQ-14-report.md` exists.
3. `docs/rounds/PQ-15.md`. Skip it if `docs/rounds/PQ-15-report.md` exists.
4. `docs/rounds/PQ-16.md`. Skip it if `docs/rounds/PQ-16-report.md` exists.
5. `docs/rounds/PQ-17.md`. Skip it if `docs/rounds/PQ-17-report.md` exists.
6. `docs/rounds/PQ-18.md`. Skip it if `docs/rounds/PQ-18-report.md` exists.
7. `docs/rounds/PQ-19.md`. Skip it if `docs/rounds/PQ-19-report.md` exists.
8. `docs/rounds/PQ-20.md`. Skip it if `docs/rounds/PQ-20-report.md` exists.
9. `docs/rounds/PQ-21.md`. Skip it if `docs/rounds/PQ-21-report.md` exists.
10. `docs/rounds/PQ-22.md`. Skip it if `docs/rounds/PQ-22-report.md` exists.
11. `docs/rounds/PQ-23.md`. Skip it if `docs/rounds/PQ-23-report.md` exists.
12. `docs/rounds/PQ-24.md`. Skip it if `docs/rounds/PQ-24-report.md` exists.
13. `docs/rounds/PQ-25.md`. Skip it if `docs/rounds/PQ-25-report.md` exists.

**From now on, do not wait for GitHub's checks and do not poll GitHub's API.** It is rate-limited and shared by every builder on this network. Push and go straight on to the next round. Write "GitHub: left to the reviewer" in the report. The reviewer watches the checks and sends a fix round if one fails.

Do the first one that is not done yet. **When all are done, do not stop yet:** run `sleep 600`, then read this file again, up to 12 times (two hours). The reviewer adds rounds here while you work. Stop only if nothing new has appeared after the 12th look.
