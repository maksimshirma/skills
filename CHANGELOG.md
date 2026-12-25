# Changelog

## 0.14.0

- Smell scan as an artifact, not a verdict: new `review-feature/scripts/smell.mjs` saves a duplication/complexity scan to `docs/<feature>/smell.txt` — the project's own scanner given explicitly after `--`, or jscpd autodetected from `.jscpd.json` / a `jscpd` key in package.json, or a loud recorded skip. `review-feature` gained a non-blocking check: the artifact must exist; its findings are reported as refactor task candidates citing the artifact, never turning the verdict. Thresholds and config stay in the project.
- Canonical reference: an optional `canonical: <path>` scalar in `freedom-map.yml` names the project's reference slice (a real vertical feature that passed the pipeline). The zones check prints it and FAILs when the path rots. `implement-task` reads it before writing code (write new code in its form: decreasing abstraction, stepdown); `review-task` checks the code's form against it, naming deviations line by line — structural patterns only.

## 0.13.0

- Freedom-map enforcement is now a script gate, not prose: `check.mjs zones docs/<feature> [--base <rev>]` (both copies: `spec-check` and `mark-tasks`) reads `freedom-map.yml` in the project root, takes the changed files (`git status` plus `git diff --base`) and prints each with its zone; a red or unlisted path FAILs unless `docs/<feature>/approvals.txt` carries its line. Approvals are artifacts: `path — reason — approved by <name>, YYYY-MM-DD`, written down by `implement-task` after the user's explicit yes; removing the line revokes the approval. `implement-task` runs the check before reporting (step 4), `review-task` requires its PASS in the verdict.
- Red runs are machine artifacts: `write-acceptance` saves the failing run to `docs/<feature>/red-run.txt` (`run at:` / `command:` / `exit code:` headers plus the raw runner output) instead of retelling it. `check.mjs` validates the artifact (non-empty, headers present, exit code non-zero) and FAILs `acceptance-tests.txt` when `red-run.txt` is missing; `review-task` reads the artifact, not the report's summary.
- `review-feature` gains a conventions check: every rule of the project's instruction files (`CLAUDE.md`, `AGENTS.md`, ...) is either verified by a command the reviewer ran or cited with evidence (`file:line`) in the report; a rule with neither counts as not done.
- Repo principle "Gates are code" recorded in the repo `CLAUDE.md`: every pipeline gate must be an executable check, prose carries only what no machine can check, machine artifacts over retold results.

## 0.12.0

- Review history: every review with a rework loop (`spec-review`, `cases-review`, `review-task`, `review-docs`) appends its result to a review log `docs/<feature>/reviews/<subject>.md` (subject: `spec`, `cases`, `<task-id>`, `docs`) as the next `## Round <N>`; each review skill carries the canonical file shape (header, round block, `Fixes` block) in a "Review log" section. The skill that fixes the findings (`spec-write`, `spec-cases`, `implement-task`, `write-acceptance`, `write-docs`) records what each fix changed under the last round (`Fixes (<skill>):`, one `<place> — <what changed>` line per finding). The next round gets the log as an input and checks that every earlier finding is resolved in the artifact itself, not only answered in the log. `review-feature` stays one-shot: its findings return through the stage loops that carry their own logs.

## 0.11.0

- `spec-cases`: rules for `Then` quality — an exact expectation (concrete values/identifiers/counts from the spec, explicit cardinality) and a named observation point for every `Then`; internal invariants without a boundary view need a spec Decision with an observable proxy. New process steps: self-check before `cases-review` (fail-on-wrong-implementation simulation, value provenance, observation point) and rework after a FAIL (sweep the whole file for the finding's class, simulate before resending).
- `cases-review`: checks data provenance (every concrete value a step asserts is defined in the spec) and exact cardinality; every finding names its class and lists all its instances in the file.
- `spec-write` + template: grilling closes questions at acceptance altitude — the data acceptance will assert on (example entities, names/counts, sections, payloads) is decided in the spec, not left for scenarios to invent. `spec-review` checks the same.

## 0.10.0

- New plugin hook (`hooks/hooks.json`, `UserPromptSubmit`): `hooks/retro-remind.mjs` injects a one-line reminder to invoke `retro-capture` on every user message inside a git repository. The skill description alone proved not salient enough: the agent did not call the capture during work, so misses went unlogged.

## 0.9.0

- The spec is now one vertical behaviour: a single user-visible capability that flows through all layers of the app and can be observed in the running one. Slices are gone — the skill `spec-slice`, the `slices/` and `cases/` folders and the task field `slice` are removed; several behaviours mean several features.
- New format `docs/<feature>/acceptance.feature`: Gherkin acceptance scenarios written by `spec-cases` and reviewed by `cases-review`. Tags: entry point (`@api`, `@ui`, ...), criterion coverage (`@ac<N>`, pointing at the spec's numbered criteria) and scenario id (`@s<N>`, referenced by tasks). The spec template lost the "Slices" section; its acceptance criteria are numbered `AC1..ACn`.
- The human part of the pipeline ends at `cases-review`: spec and Gherkin scenarios approved by the user, then the agent works from artifacts. `spec-tasks` cuts the tasks on its own — first an acceptance task (`kind: "acceptance"`), then implementation tasks (`scenarios: ["s<N>"]`), every task depending on the acceptance task directly or through the chain.
- New skill `write-acceptance` (set `implementation`): executes the acceptance task — translates the scenarios into executable acceptance tests listed in `docs/<feature>/acceptance-tests.txt`, runs them red and stops at the human gate (the user verifies the tests are correct before the feature continues). After the ok the tests are untouchable; an edit is a return.
- Implementation phases merged: `write-tests`, `review-tests`, `write-code` and `review-code` are replaced by `implement-task` (code until the acceptance tests pass, plus the agent's own unit/integration tests, within the freedom map) and `review-task` (one clean-context review with an "Acceptance tests" and a "Code" block; the acceptance-test block carries the fitting checklist: softened assertion, mock of the thing under test, lost negative, "does not crash" only, expected copied from the code). Task statuses `tests`, `test_review`, `code`, `code_review` are replaced by `implement`, `review` (existing `tasks.json` files must be updated).
- Freedom map: `freedom-map.yml` in the project root with `green`/`yellow`/`red` globs (unlisted = red). `implement-task` enforces it (a red touch needs the user's approval), `review-task` verifies it.
- `check.mjs` gates the Gherkin file (tags, steps, coverage), the numbered spec criteria and the new tasks schema (acceptance task, scenario references); `spec-branch` commits spec, scenarios and tasks as the handoff commit.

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
