# maksimshirma-skills

Claude Code plugin with personal agent skills, grouped into sets by topic. Each set lives in `skills/<set>/`.

| Set | Topic |
|---|---|
| [spec-driven](#spec-driven) | Specification stage: one vertical behaviour per spec -> review -> Gherkin acceptance scenarios, all decided by the user; then the agent cuts tasks and makes the branch |
| [implementation](#implementation) | Implementation stage: the acceptance task turns the scenarios into red tests behind a human gate, then code, one clean-context review per task, within a freedom map |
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
| Specification | the user starts a feature | spec and Gherkin scenarios PASS, tasks cut, the `spec-branch` handoff commit | none |
| Implementation | Specification exit | every task `done`: the acceptance tests approved by the user, implementation reviewed, the user's ok | a defect in spec, scenario, acceptance test or task goes to Specification |
| Confirmation | every task `done` | reviewed documentation, full review PASS, the user's ok | a code defect goes to Implementation, a spec defect to Specification |
| Retro | the user's request | `retro-run` written | none |

The whole pipeline:

```
spec-write -> spec-check -> spec-review -> spec-cases -> cases-review -> spec-tasks -> spec-branch
  -> mark-tasks (write-acceptance for the acceptance task, then implement-task -> review-task per task)
  -> write-docs -> review-docs -> review-feature -> retro (on request)
```

Work resumes from artifacts (task statuses, gate results, `stale.txt`), never from chat memory.

Reviews keep a log. Every round of `spec-review`, `cases-review`, `review-task` and `review-docs` appends its result to `docs/<feature>/reviews/<subject>.md` (subject: `spec`, `cases`, `<task-id>`, `docs`) as the next `## Round <N>`; the skill that fixes the findings (`spec-write`, `spec-cases`, `implement-task`, `write-acceptance`, `write-docs`) records what each fix changed under the same round; the next round gets the log and checks that every earlier finding is resolved in the artifact itself. `review-feature` stays one-shot: its findings return through the stage loops that carry their own logs.

Return rule for a defect found at stage N that comes from an earlier stage M:

1. Stop the work. The miss is logged by `retro-capture` with `stage` = M and `caughtStage` = N.
2. The user confirms the return.
3. Fix the artifact of M and pass its gate again.
4. Build the list of everything built on it by the chain spec -> scenarios -> acceptance tests -> tasks -> code -> docs and by references (`task.scenarios`, `@ac<N>` tags, the lines of `acceptance-tests.txt`); the user confirms the list. Write it into `docs/<feature>/stale.txt`, one artifact per line, and reset its tasks to `todo`. `check.mjs` FAILs while the file is not empty; remove a line once its artifact is re-checked.

## spec-driven

The agent proposes and asks; every decision is made by the user. One spec = one vertical behaviour: a single user-visible capability that flows through all layers of the app and can be observed in the running one. The human thinking ends at `cases-review`: spec and Gherkin scenarios approved, the feature is handed to the agent (`spec-tasks` cuts the tasks on its own, `spec-branch` makes the handoff commit).

```
spec-write -> spec-check -> spec-review -> spec-cases -> cases-review -> spec-tasks -> spec-branch -> mark-tasks
```

| Skill | What it does |
|---|---|
| `spec-write` | Writes `docs/<feature>/spec.md` from the template, closes questions via grilling |
| `spec-check` | Script gate: `scripts/check.mjs` checks limits, sections, open questions and the tasks.json schema; it passes no semantic judgement |
| `spec-review` | Semantic review of the spec by a separate agent with a clean context (fallback: a new session, else a marked review in place) |
| `spec-cases` | Gherkin acceptance scenarios in `docs/<feature>/acceptance.feature`: tags `@api`/`@ui` (entry point), `@ac<N>` (criterion), `@s<N>` (id); the agent proposes, the user approves |
| `cases-review` | Review of the scenarios against the spec by a separate agent with a clean context |
| `spec-tasks` | Cuts the vertical feature into tasks in `tasks.json` on the agent's own — first an acceptance task, then implementation tasks; the handoff to the implementing agent |
| `spec-branch` | Creates branch `feat/<feature>` from the default branch and a worktree, moves `docs/<feature>/` there, commits it as the first (handoff) commit |

Grilling and "ok" gates use tabbed questions (`AskUserQuestion`) when the agent has the tool, text otherwise; a tab question carries its material inside the question or `preview`.

Moving to the next stage is forbidden while `spec-check` FAILs or "Open questions" are not empty.

Layout in a project:

```
docs/<feature>/             # kebab-case, one vertical behaviour
  spec.md                   # ≤150 lines, ≤8000 chars, criteria AC1..ACn
  acceptance.feature        # Gherkin scenarios, no size limit
  acceptance-tests.txt      # executable acceptance test files, one path per line (written at implementation)
  tasks.json
  reviews/                  # review logs, one file per subject: spec.md, cases.md, <task-id>.md, docs.md
```

Templates: `skills/spec-driven/spec-write/templates/spec.md`, `skills/spec-driven/spec-cases/templates/acceptance.feature`.

Dependency — the `grilling` skill from Matt Pocock's set:

```bash
claude plugin install mattpocock-skills@claude-plugins-official
```

Running the check script:

```bash
node skills/spec-driven/spec-check/scripts/check.mjs docs/<feature>/spec.md docs/<feature>/acceptance.feature docs/<feature>/tasks.json
```

## implementation

Implementation stage of the pipeline. The first task (`kind: acceptance`) translates the Gherkin scenarios into executable acceptance tests and stops at the human gate: the user verifies the tests are correct before anything continues. `mark-tasks` orchestrates the cycle; the review runs in a separate agent with a clean context. Unit and integration design below the acceptance level belongs to the implementing agent.

```
todo -> implement -> review -> done        (blocked from any status; a return goes to todo)
```

| Skill | What it does |
|---|---|
| `mark-tasks` | Orchestrator: picks a ready task, runs the feature gate, routes the acceptance task to `write-acceptance` and the rest to `implement-task`, drives the statuses, asks for the user's ok before `done`, handles returns (`stale.txt`) |
| `write-acceptance` | Translates the Gherkin scenarios into executable acceptance tests listed in `acceptance-tests.txt`, runs them red, stops for the user's verification |
| `implement-task` | Code of a task until the acceptance tests pass, plus the agent's own unit/integration tests — within the freedom map |
| `review-task` | Review of the acceptance tests and the code against the spec, the scenarios and the freedom map, in a clean context; the report has an "Acceptance tests" and a "Code" block |

The freedom map `freedom-map.yml` in the project root lists module globs by zone: `green` (full freedom), `yellow` (freedom while the acceptance tests are green), `red` (engineer approval required); unlisted paths count as red. `implement-task` stops on a red touch without approval; `review-task` verifies the zones of every touched file.

## confirmation

Confirmation stage: runs after every task is `done`. Reviews run in a separate agent with a clean context.

| Skill | What it does |
|---|---|
| `write-docs` | Updates the project's own documentation by its conventions (README, docs, API, CHANGELOG, comments), then stops for the user's ok |
| `review-docs` | Review of the documentation against the code, in a clean context |
| `review-feature` | Full review: criteria met with evidence, every scenario tested, checks green, docs match code, no `stale.txt`, nothing outside the feature's scope. Ends with a report in which every line links to the spec provision and to the evidence (`file:line`, a test, a command), so the user can verify it |

## retro

Skills that make an agent's recurring mistakes visible and fix their causes. They know nothing about other skills or a pipeline and work on any project.

| Skill | What it does |
|---|---|
| `retro-capture` | Records one miss in the project's log. The agent calls it when the user corrects the agent, a review or a gate sends work back, a task is blocked, a spec gap is found or a rule was broken |
| `retro` | Retrospective on request: reads the new misses, groups them by root cause, checks whether earlier fixes held, proposes fixes (a mechanical check first, then a skill or template, then prose in an instruction file) and applies the approved ones. The report is shown in chat |

The plugin ships a `UserPromptSubmit` hook (`hooks/retro-remind.mjs`) that reminds the agent of `retro-capture` on every user message inside a git repository — the skill description alone is not salient enough mid-task for the agent to call it on its own.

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
