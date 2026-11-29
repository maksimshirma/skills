# 001 Week calculation

## Source

- [Purpose](../spec.md#purpose)
- [How it works](../spec.md#how-it-works)
- [Decisions](../spec.md#decisions)
- [Acceptance criteria](../spec.md#acceptance-criteria)

## Aspect boundary

How a concrete date becomes `year`, `quarter`, `week`, and how the agent turns a phrase into that date. Script arguments and output are in 002.

## Summary

"Today" is the local moment shifted back by 4 hours. The agent resolves the user's phrase to an exact date from that today. The Monday of that date's week decides the year and quarter; the week number counts Mondays from the first Monday on or after the quarter's 1st day. The week rule is imported from `create-structure/scripts/plan.mjs` (`quarterWeeks`).

## Details/contract

| Phrase | Date (resolved by the agent) |
|---|---|
| exact date | that date; without a year, the year of today |
| today / tomorrow / day after tomorrow / yesterday | today + 0 / 1 / 2 / -1 days |
| bare weekday | nearest such day, today included |
| this week + weekday | that day in the Mon-Sun week of today |
| next week + weekday | that day in the Mon-Sun week of today + 7 days |

- Any other reference ("last Thursday", "in 3 weeks"): the agent works out an exact date itself or asks the user.
- Past dates and weeks are allowed like future ones.
- Monday = date minus (weekday - Monday) days; year and quarter are those of the Monday.
- Week number = (Monday - first Monday on or after the quarter's 1st day) / 7 + 1; a quarter has 13 or 14 weeks.
- Reference results: 3.12.2026 -> 2026 q4 w9; 1.01.2027 -> 2026 q4 w13; 4.01.2027 -> 2027 q1 w1; 4.10.2024 -> 2024 q3 w14.

## Decisions

- **The week rule is imported from `create-structure/scripts/plan.mjs`, not duplicated** — one source of truth, both skills always agree; duplication rejected.
- **The agent resolves the supported references: exact date (with or without year), today/tomorrow/day after tomorrow/yesterday, bare weekday, this/next week + weekday** — a year-less date gets the year of today, no rollover.
- **Past dates and weeks are allowed like future ones** — the user may fill or correct a past week; an error for past weeks rejected.

## Open questions

## Acceptance criteria

- [ ] "Thursday next week" at Sunday 29.11.2026 gives `year: 2026, quarter: 4, week: 9`.
- [ ] At 01:30 on Saturday night "tomorrow" is Saturday's date.
- [ ] 1.01.2027 -> 2026 q4 w13; 4.01.2027 -> 2027 q1 w1; 4.10.2024 -> 2024 q3 w14.
- [ ] A bare weekday equal to today resolves to today.

## Tasks

- T1 — Week of a date
- T2 — Phrase resolution rules for the agent
