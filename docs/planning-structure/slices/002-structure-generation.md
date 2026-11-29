# 002 Structure generation

## Source

- [Scope](../spec.md#scope)
- [How it works](../spec.md#how-it-works)
- [Decisions](../spec.md#decisions)
- [Acceptance criteria](../spec.md#acceptance-criteria)

## Aspect boundary

Which notes a year consists of, their paths, week counting and what "extend" skips. Template content is 001; the actual writing into the vault is 003.

## Summary

For a year YYYY the skill computes the full list of notes: the year note, four quarter notes and a week note for every week. It then creates only those that do not exist yet and reports created and skipped notes. A new year and an existing year differ only in how many notes are already there.

## Details/contract

Layout under the vault:

```
<planningDir>/<YYYY>/plan.md                 planningDir default: Planning
<planningDir>/<YYYY>/q<N>/q<N>.md         N = 1..4
<planningDir>/<YYYY>/q<N>/w<K>.md         K = 1..weeks of the quarter
```

Weeks:
- A week starts on Monday and belongs to the quarter containing its Monday.
- `w1` is the first week whose Monday is on or after the 1st day of the quarter.
- A quarter has as many weeks as it has Mondays; a boundary week stays in one quarter.

Extend:
- An existing note is never read for changes, touched or overwritten.
- Skipped notes are listed in the report next to created ones.

## Decisions

- **Any four-digit integer year is accepted, past years included; other input is a script error** — no further limits.

- **Report has three blocks: `Created (N): <paths>`, `Skipped, already exist (N): <paths>`, `Warnings: ...`; week paths are collapsed into a range (`q1/w1..w13`)** — short and readable; full path list rejected.

- **The unit of a request is always a whole year; no quarter-only or week-only request** — a partial year is completed by a repeated run; a quarter mode rejected.
- **The script checks which notes exist by read-only `fs` access and outputs only the missing ones; writing is only through the CLI without `overwrite`** — deterministic, independent of unknown CLI behaviour.

- **A dependency-free Node script in `scripts/` computes weeks, paths and template substitution and prints JSON; the agent only creates notes through the CLI** — dates and substitution must be deterministic; letting the agent compute them rejected.

## Open questions


## Acceptance criteria

- [ ] "Create year YYYY" yields `plan.md`, four `q<N>/q<N>.md` and a `w<K>.md` per Monday of each quarter.
- [ ] 2027: q1 has weeks w1 (04.01) to w13 (29.03); a week crossing a quarter border exists in one quarter only.
- [ ] A rerun on a complete year creates nothing and reports all notes as skipped.
- [ ] A rerun on a year missing some notes creates exactly the missing ones.

## Tasks

- T4 — Planner script: year note list and weeks
- T5 — Planner script: existing notes and JSON output
