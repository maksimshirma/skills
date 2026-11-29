# 002 Script interface

## Source

- [Scope](../spec.md#scope)
- [Decisions](../spec.md#decisions)
- [Acceptance criteria](../spec.md#acceptance-criteria)

## Aspect boundary

How the agent calls the Node script and reads its answer. The date and week rules are in 001.

## Summary

The script has two modes. `today` prints the local date shifted back by 4 hours, so the day-boundary logic stays in tested code. `--date` takes an exact date, which the agent resolved from the phrase, and prints year, quarter and week. The script reads no vault files and no config.

## Details/contract

- `node find-week.mjs today [--now <ISO datetime>]` -> one line `YYYY-MM-DD <weekday>` (e.g. `2026-11-29 sun`); `--now` replaces the system clock.
- `node find-week.mjs --date YYYY-MM-DD` -> three lines on stdout and nothing else:
  ```
  year: 2026
  quarter: 4
  week: 9
  ```
- Any error (invalid or unparsable date, unknown argument, bad `--now`): exit 1, message on stderr, empty stdout.
- The agent never guesses a date: an unclear or missing time reference is asked from the user.

## Decisions

- **One date argument `--date`; the agent resolves the phrase, the script does the arithmetic** — keeps the CLI small; script flags for weekdays and weeks rejected.
- **A `today` mode gives the 04:00-shifted date** — the shift stays in tested code, not in the agent's arithmetic; agent-side shift rejected.
- **The week answer is three lines `year: N`, `quarter: N`, `week: N`** — one-line and JSON rejected.
- **Exit 1 for every error, message on stderr** — same as `plan.mjs`; separate codes rejected.

## Open questions

## Acceptance criteria

- [ ] `--date` prints exactly the lines `year`, `quarter`, `week` and no path or note name.
- [ ] `today` returns the local date shifted back by 4 hours; `--now` overrides the clock, without it the local clock is used.
- [ ] An invalid date: non-zero exit, empty stdout.
- [ ] The script reads and writes no vault files.

## Tasks

- T3 — CLI skeleton and today mode
- T4 — --date mode
