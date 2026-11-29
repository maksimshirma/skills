# Find week

## Type

feature

## Purpose

The user asks the agent to put something into a week of the plan and names the time in free form: a date, a weekday of this or next week. The agent has to work out which week of which quarter and year that is, taking the user's current date and time of day into account. The skill gives one reliable answer, used before any work with week notes.

## Scope

**In scope:**
- Skill in set `planning`, next to `create-structure`.
- Input: the user's phrase with a time reference (date, weekday, "this week", "next week") and the user's current date and time.
- Output: `year`, `quarter` (1-4) and `week` (number in the quarter), three lines.
- Time of day affects which calendar date counts as "today".

**Out of scope:**
- Writing tasks or any content into week notes.
- Creating missing notes (that is `create-structure`).
- Any dependency on the Obsidian vault, note paths or the `.planning.json` config: the output is not a path.

## How it works

1. User -> "next week on Thursday a meeting with friends, add it to the week" -> agent takes the current date and time, finds the date of that Thursday, finds the Monday of its week, derives quarter and week number -> agent gets `year: 2026, quarter: 4, week: 9` for the date 3.12.2026.
2. User -> names an exact date -> agent finds the Monday of its week and derives year, quarter, week number the same way.
3. User -> writes shortly after midnight -> agent treats the time before 04:00 as the previous day when deciding what "today", "tomorrow" and a bare weekday mean.

## Decisions

- **The skill only locates the week; writing the task is a separate step** — `create-structure` also does not fill notes; locate-and-write rejected.
- **The day ends at 04:00 local time: before 04:00 "today" is the previous calendar date; the cutoff is fixed, not configurable** — matches how a person who works late speaks; midnight cutoff and a config key rejected.
- **The answer is the three lines `year: <year>`, `quarter: 1 | 2 | 3 | 4`, `week: <number>`, only these three fields, not a note path or name and no reasoning chain** — the skill must not depend on the Obsidian structure; chain rejected.
- **Week numbering is the same as in `create-structure`: Mon-Sun, a week belongs to the quarter and year of its Monday, w1 is the first week whose Monday is on or after the quarter's 1st day; a quarter may have 14 weeks** — both skills must agree, otherwise the located week has no note. Example: 4.10.2024 (Friday, its Monday is 30.09) gives `year: 2024, quarter: 3, week: 14`.
- **A bare weekday means the nearest upcoming one, today included; "this week" / "next week" + weekday means that day inside the Mon-Sun week of today / of today + 7 days** — today excluded and always-ask rejected.
- **A dependency-free Node script does the date arithmetic: `today` mode gives the 04:00-shifted date, `--date` mode gives year, quarter and week; the agent turns the phrase into an exact date** — arithmetic is error-prone for an LLM and a script is testable; SKILL.md-only and time-logic flags in the script rejected.
- **Current date and time come from the system clock in the local timezone; `--now <ISO datetime>` overrides it in `today` mode** — no timezone setting.
- **An unclear or missing time reference: the agent asks the user; the script exits non-zero with a message on an invalid or unparsable date** — the agent never guesses a date.

## Open questions

## Acceptance criteria

- [ ] For Sunday 29.11.2026 and the request "Thursday next week" the answer is the lines `year: 2026`, `quarter: 4`, `week: 9`.
- [ ] A request at 01:30 on a Saturday night saying "tomorrow" resolves to Saturday's date, not Sunday's.
- [ ] The answer has exactly the fields `year`, `quarter`, `week` and contains no path or note name.
- [ ] The skill does not read, create or edit any vault files.
- [ ] 1.01.2027 gives `year: 2026, quarter: 4, week: 13`; 4.01.2027 gives `year: 2027, quarter: 1, week: 1`; 4.10.2024 gives `year: 2024, quarter: 3, week: 14`.
- [ ] An invalid date makes the script exit non-zero without an answer.
- [ ] `today` mode returns the local date shifted back by 4 hours.
- [ ] A bare weekday equal to today resolves to today.
- [ ] The skill is registered in `plugin.json` and README, the version is bumped, `CHANGELOG.md` has an entry.

## Slices

- [001-week-calculation](slices/001-week-calculation.md) — phrase to exact date, date to year/quarter/week, the week rule.
- [002-script-interface](slices/002-script-interface.md) — Node script modes `today` and `--date`, output, errors.
- [003-skill-packaging](slices/003-skill-packaging.md) — skill in set `planning`, plugin registration, release.
