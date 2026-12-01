# Changelog

## 0.8.0

- New set `confirmation`: `write-docs` (updates the project's own documentation by its conventions, then the user's ok), `review-docs` (clean-context review against the code) and `review-feature` (full review in a clean context; the report cites the spec provision and the evidence for every check, so the user can verify it).

## 0.7.0

- New set `implementation`. `mark-tasks` moved there from `spec-driven` (the skill name is unchanged) and became the orchestrator of a task cycle `todo -> tests -> test_review -> code -> code_review -> done`; the user's ok is needed after the test review and before `done`; tests must fail for the right reason before the code is written; a return to an earlier stage goes through `stale.txt`.
- New skills `write-tests`, `review-tests`, `write-code`, `review-code`; both reviews run in a separate agent with a clean context.
- Task statuses changed: `in_progress` and `review` are replaced by `tests`, `test_review`, `code`, `code_review` (existing `tasks.json` files with the old statuses must be updated).

## 0.6.0

- `spec-check` is now a script gate only; the semantic review moved to the new `spec-review`, run by a separate agent with a clean context (fallback: a new session, else a review in place marked `isolation: no`).
- New skills `spec-cases` and `cases-review`: test cases of a slice in `cases/NNN-<aspect>.md` in a strict block format (`covers`, `level`, `given`, `steps`, `expected`), no size limits. Pipeline order: slice -> cases -> tasks -> branch.
- Slice acceptance criteria are numbered `AC<n>`; `check.mjs` validates cases (format, coverage of every criterion, dangling references, per-level counts) and the optional task field `cases` (every case belongs to a task).
- `check.mjs` fails while `docs/<feature>/stale.txt` is not empty (artifacts to re-check after a return to an earlier stage). README gets a "Pipeline stages" section with entry, exit and return rules.

## 0.5.0

- New set `retro`: `retro-capture` records a miss of the agent in a per-project append-only log, `retro` processes the log (root causes, check of earlier fixes, proposed fixes by priority) and applies approved fixes. Works with any agent and project; the log lives outside the repo under `$AGENT_RETRO_HOME` / XDG state dir.
- New root `scripts/`: one source per script, copies inside skills (`copies.json`, `sync.mjs`), tests for equality of copies and for the absence of agent-specific paths in scripts. `check.mjs` embeds the section lists of the templates so every copy works alone.
- New script `retro-log.mjs` (commands `add`, `tags`, `begin`, `run`, `prune`, `read`).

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
