---
name: find-week
description: Find which planning week a date or a phrase like "Thursday next week" falls into - returns year, quarter and week number. Use when the user names a day or a week for a task, meeting or note and the agent must know which week plan it belongs to.
---

Locates a planning week. It returns only `year`, `quarter` and `week`; it never reads, creates or edits notes and does not depend on the vault layout. Creating missing notes is `create-structure`.

## Requirements

Node. No vault, no config.

## Procedure

1. Run `node <this skill's folder>/scripts/find-week.mjs today` to get today's date and weekday.
2. Resolve the user's phrase to one exact date (see Resolving the phrase).
3. Run `node <this skill's folder>/scripts/find-week.mjs --date YYYY-MM-DD`.
4. Report the three lines to the user (or hand them to the next step) and nothing else.

## Resolving the phrase

Resolve the phrase to one exact date, counting from "today" - the output of `today`. Never use the raw clock: before 04:00 local time "today" is still the previous day.

| Phrase | Date |
|---|---|
| exact date | that date; without a year, the year of today |
| today / tomorrow / day after tomorrow / yesterday | today + 0 / 1 / 2 / -1 days |
| bare weekday ("on Thursday") | nearest such day, today included |
| this week + weekday | that day in the Mon-Sun week of today |
| next week + weekday | that day in the Mon-Sun week of today + 7 days |

- Any other reference ("last Thursday", "in 3 weeks"): work out an exact date yourself, or ask the user. Never guess a date.
- Past dates and weeks are allowed like future ones.
- Example: today is Sunday 2026-11-29, "Thursday next week" is 2026-12-03, which gives `year: 2026, quarter: 4, week: 9`.

## Script

`scripts/find-week.mjs` (Node, no dependencies):

| Call | Output (stdout) |
|---|---|
| `today [--now <ISO datetime>]` | `YYYY-MM-DD <weekday>`, the local date shifted back by 4 hours, e.g. `2026-11-29 sun`; `--now` replaces the system clock |
| `--date YYYY-MM-DD` | exactly three lines: `year: 2026`, `quarter: 4`, `week: 9` |

Any error (invalid or unparsable date, unknown argument, bad `--now`): exit 1, message on stderr, empty stdout. Tell the user what was wrong; for an unclear time reference ask instead of retrying with a guess.

## Week rule

A week is Monday-Sunday and belongs to the quarter and year of its Monday; `week` 1 is the first week whose Monday is on or after the quarter's 1st day, so a quarter has 13 or 14 weeks. The rule is imported from `create-structure`, so both skills always agree. Example: 2027-01-01 is `year: 2026, quarter: 4, week: 13`.
