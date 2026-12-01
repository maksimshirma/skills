# maksimshirma-skills

Claude Code plugin with personal agent skills, grouped into sets by topic. Each set lives in `skills/<set>/`.

| Set | Topic |
|---|---|
| [spec-driven](#spec-driven) | Specification stage: spec -> review -> slices -> test cases -> tasks -> branch, every decision made by the user |
| [implementation](#implementation) | Implementation stage: tests -> test review -> code -> code review for every task, orchestrated by `mark-tasks` |
| [confirmation](#confirmation) | Confirmation stage: documentation, its review and a full review with a verifiable report |
| [retro](#retro) | Retrospective over an agent's recurring mistakes: capture to a log, find root causes, fix the instructions. Any agent, any project |
| [planning](#planning) | Personal planning in an Obsidian vault: year / quarter / week structure from your templates |

## Install

```bash
claude plugin marketplace add maksimshirma/skills
claude plugin install maksimshirma-skills@maksimshirma
```

The repo is private: installing requires read access to it via your git credentials.

Skills are namespaced: `maksimshirma-skills:<skill>`.

Update to the latest released version:

```bash
claude plugin marketplace update maksimshirma
claude plugin update maksimshirma-skills@maksimshirma
```

## Development

Scripts have one source in the root `scripts/` and identical copies inside the skills that use them (agents often install a single skill folder). `scripts/copies.json` lists the copies; after editing a source run `node scripts/sync.mjs`, and `node --test scripts/*.test.mjs` fails when a copy differs.

Try local changes without installing:

```bash
claude --plugin-dir /path/to/skills
```

Every user-visible change bumps `version` in `.claude-plugin/plugin.json` and gets a `CHANGELOG.md` entry; without a bump `plugin update` does not pick it up. Validate with `claude plugin validate .`.

## Pipeline stages

Development with an agent goes through three stages; the retrospective stands apart from them (set `retro`). Every stage has an entry and an exit that can be checked from artifacts.

| Stage | Entry | Exit | Return |
|---|---|---|---|
| Specification | the user starts a feature | spec, slices, cases and `tasks.json` PASS; the `spec-branch` commit | none |
| Implementation | Specification exit | every task `done`: tests and code reviewed, the user's ok | a defect in spec, slice, case or task goes to Specification |
| Confirmation | every task `done` | reviewed documentation, full review PASS, the user's ok | a code defect goes to Implementation, a spec defect to Specification |
| Retro | the user's request | `retro-run` written | none |

The whole pipeline:

```
spec-write -> spec-check -> spec-review -> spec-slice -> spec-cases -> cases-review -> spec-tasks -> spec-branch
  -> mark-tasks (write-tests -> review-tests -> write-code -> review-code, per task)
  -> write-docs -> review-docs -> review-feature -> retro (on request)
```

Work resumes from artifacts (task statuses, gate results, `stale.txt`), never from chat memory.

Return rule for a defect found at stage N that comes from an earlier stage M:

1. Stop the work. The miss is logged by `retro-capture` with `stage` = M and `caughtStage` = N.
2. The user confirms the return.
3. Fix the artifact of M and pass its gate again.
4. Build the list of everything built on it by the chain spec -> slices -> cases -> tasks -> tests and code -> docs and by references (`task.slice`, `task.cases`, `case.covers`); the user confirms the list. Write it into `docs/<feature>/stale.txt`, one artifact per line, and reset its tasks to `todo`. `check.mjs` FAILs while the file is not empty; remove a line once its artifact is re-checked.

## spec-driven

The agent proposes and asks; every decision is made by the user.

```
spec-write -> spec-check -> spec-review -> spec-slice -> spec-check (each slice) -> spec-cases -> cases-review -> spec-tasks -> spec-branch -> mark-tasks
```

| Skill | What it does |
|---|---|
| `spec-write` | Writes `docs/<feature>/spec.md` from the template, closes questions via grilling |
| `spec-check` | Script gate: `scripts/check.mjs` checks limits, sections, open questions and the tasks.json schema; it passes no semantic judgement |
| `spec-review` | Semantic review of the spec by a separate agent with a clean context (fallback: a new session, else a marked review in place) |
| `spec-slice` | Splits the spec into slices `slices/NNN-<aspect>.md` |
| `spec-cases` | Test cases of a slice in `cases/NNN-<aspect>.md`: the agent proposes, the user approves; strict block format, no size limits |
| `cases-review` | Review of the cases against the slice and the spec by a separate agent with a clean context |
| `spec-tasks` | Cuts a slice into tasks in `tasks.json` |
| `spec-branch` | Creates branch `feat/<feature>` from the default branch and a worktree, moves `docs/<feature>/` there, commits it as the first commit |

Grilling and "ok" gates use tabbed questions (`AskUserQuestion`) when the agent has the tool, text otherwise; a tab question carries its material inside the question or `preview`.

Moving to the next stage is forbidden while `spec-check` FAILs or "Open questions" are not empty.

Layout in a project:

```
docs/<feature>/             # kebab-case
  spec.md                   # ≤150 lines, ≤8000 chars
  slices/001-<aspect>.md    # ≤60 lines, ≤3000 chars
  cases/001-<aspect>.md     # test cases, no size limit
  tasks.json
```

Templates: `skills/spec-driven/spec-write/templates/spec.md`, `skills/spec-driven/spec-slice/templates/slice.md`.

Dependency — the `grilling` skill from Matt Pocock's set:

```bash
claude plugin install mattpocock-skills@claude-plugins-official
```

Running the check script:

```bash
node skills/spec-driven/spec-check/scripts/check.mjs docs/<feature>/spec.md docs/<feature>/slices/*.md docs/<feature>/tasks.json
```

## implementation

Implementation stage of the pipeline. `mark-tasks` moved here from `spec-driven` (the skill name is unchanged); it now orchestrates the whole cycle of a task. Reviews run in a separate agent with a clean context.

```
todo -> tests -> test_review -> code -> code_review -> done        (blocked from any status; a return goes to todo)
```

| Skill | What it does |
|---|---|
| `mark-tasks` | Orchestrator: picks a ready task, runs the slice gate, drives the phases and the statuses, asks for the user's ok after the test review and before `done`, handles returns to earlier stages (`stale.txt`) |
| `write-tests` | Tests of a task from its cases, run to see them fail (red check) |
| `review-tests` | Review of the tests against the cases, in a clean context |
| `write-code` | Code of a task until the approved tests pass |
| `review-code` | Review of the code against the slice and the tests, in a clean context |

## confirmation

Confirmation stage: runs after every task is `done`. Reviews run in a separate agent with a clean context.

| Skill | What it does |
|---|---|
| `write-docs` | Updates the project's own documentation by its conventions (README, docs, API, CHANGELOG, comments), then stops for the user's ok |
| `review-docs` | Review of the documentation against the code, in a clean context |
| `review-feature` | Full review: criteria met with evidence, every case tested, checks green, docs match code, no `stale.txt`, nothing outside the slices. Ends with a report in which every line links to the spec provision and to the evidence (`file:line`, a test, a command), so the user can verify it |

## retro

Skills that make an agent's recurring mistakes visible and fix their causes. They know nothing about other skills or a pipeline and work on any project.

| Skill | What it does |
|---|---|
| `retro-capture` | Records one miss in the project's log. Its description makes the agent call it when the user corrects the agent, a review or a gate sends work back, a task is blocked, a spec gap is found or a rule was broken |
| `retro` | Retrospective on request: reads the new misses, groups them by root cause, checks whether earlier fixes held, proposes fixes (a mechanical check first, then a skill or template, then prose in an instruction file) and applies the approved ones. The report is shown in chat |

The log is one append-only file set per project, outside the repo: `$AGENT_RETRO_HOME`, else `$XDG_STATE_HOME/agent-retro`, else `~/.local/state/agent-retro` (Windows `%LOCALAPPDATA%\agent-retro`), folder `projects/<slug>-<hash>/`. Only the script `retro-log.mjs` writes it; a retrospective seals its cycle together with a `retro-run` record, and cycles older than 180 days are deleted before the next retrospective.

```bash
node skills/retro/retro/scripts/retro-log.mjs <add|tags|begin|run|prune|read>
node --test scripts/*.test.mjs
```

## planning

Skills for planning notes in an Obsidian vault. The agent creates the structure only; filling the notes is up to you.

| Skill | What it does |
|---|---|
| `create-structure` | Creates a year (`<planningDir>/<YYYY>/plan.md`, `q<N>/q<N>.md`, `q<N>/w<K>.md`) or adds the missing notes of an existing year, from your templates, through the Obsidian CLI |

Requirements: Obsidian 1.12+ with Settings -> General -> Command line interface on and the app running; Node.

Optional `.planning.json` in the vault root (all keys optional):

```json
{
  "planningDir": "Planning",
  "templatesDir": "_resources/templates",
  "templates": { "year": "year-plan", "quarter": "quarter-plan", "week": "week-plan" }
}
```

Placeholders replaced in templates: `{{year}}` (`2027`), `{{quarter}}` (`q1`), `{{week}}` (`w1`), `{{quarters}}` (four YAML list lines with `[[q1]]`..`[[q4]]`). A missing template gives an empty note and a warning. Existing notes are never touched.

Planner script (read-only, prints JSON) and its tests:

```bash
node skills/planning/create-structure/scripts/plan.mjs <YYYY>
node --test skills/planning/create-structure/scripts/plan.test.mjs
```
