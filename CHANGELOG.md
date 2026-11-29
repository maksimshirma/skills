# Changelog

## 0.4.1

- Removed the skill find-week (added in 0.4.0): the model resolves the week of a date on its own, the skill was not needed.

## 0.4.0

- New skill find-week in set `planning`: finds the planning week of a date or a phrase ("Thursday next week") and returns `year`, `quarter`, `week`. The week rule is shared with create-structure (Monday rule, 13 or 14 weeks per quarter); before 04:00 local time "today" is still the previous day. Node script with `today` and `--date` modes, no vault access.

## 0.3.2

- create-structure: every `obsidian create` call runs with a 5 s timeout. The CLI hangs intermittently after creating a note, so a timeout is not a failure: kill the call, continue, then rerun `plan.mjs` and create what is still missing (up to 3 rounds). No loop without a timeout.

## 0.3.1

- create-structure: every `obsidian create` call runs with a timeout; on a timeout or error stop and rerun `plan.mjs` to create only what is still missing, no unbounded or background loops.

## 0.3.0

- New set `planning` with the skill create-structure: creates the planning structure of a year (year note, four quarter notes, a week note per Monday) or adds the missing notes to an existing year. Templates and their names come from `.planning.json` (`templatesDir`, `templates`, `planningDir`), placeholders `{{year}}`, `{{quarter}}`, `{{week}}`, `{{quarters}}` are replaced, notes are created through the Obsidian CLI (1.12+).

## 0.2.0

- Grilling and "ok" gates in spec-write, spec-slice, spec-tasks use tabbed questions (`AskUserQuestion`) when available; questions are self-contained, batches of 4, text fallback.
- New skill spec-branch: branch from the default branch, worktree `../<repo>-<feature>`, first commit with spec, slices and tasks.
- mark-tasks warns once when the current branch is not the feature branch.

## 0.1.0

- spec-driven set: spec-write, spec-check, spec-slice, spec-tasks, mark-tasks — the spec -> slices -> tasks pipeline.
