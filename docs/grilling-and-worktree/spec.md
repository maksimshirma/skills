# Grilling and worktree

## Type

feature

## Purpose

Grilling in the spec-driven skills asks questions as plain text, but the user liked the tabbed question UI of Claude (`AskUserQuestion`) and wants it used when the agent can use it. Separately, after the spec, slices and tasks are ready there is no step that puts them into a dedicated branch and worktree, so implementation starts without an isolated first commit with the planning artifacts.

## Scope

**In scope:**
- Grilling in `spec-write`, `spec-slice`, `spec-tasks` asks via tabbed questions when the agent has the capability.
- A new skill that creates a branch from the default branch, a worktree, and commits spec, slices and tasks as the first commit.
- `mark-tasks` warns when run outside the feature branch.

**Out of scope:**
- Changing the `mattpocock-skills:grilling` skill itself.

## How it works

1. User runs grilling in a spec-driven skill -> agent has the tabbed-question capability -> user answers in tabs.
2. User runs grilling, agent has no such capability -> user gets the current text questions.
3. User finishes tasks for a feature -> runs the new skill -> gets a branch from master, a worktree, and a first commit with spec, slices and tasks.

## Decisions

- **Tabs via wrapper rules in `spec-write`, `spec-slice`, `spec-tasks`; `mattpocock-skills:grilling` is untouched** — no duplicated grilling skill; rejected: own grilling variant in this repo.
- **Tabs apply in every stage that has grilling** — one behaviour across the pipeline; rejected: `spec-write` only.
- **New skill `spec-branch` in the `spec-driven` set, between `spec-tasks` and `mark-tasks`** — it is part of the pipeline.
- **Base branch is detected (origin/HEAD, else master/main); ask if it cannot be detected** — works in repos where the default is not master; rejected: hard-coded master.
- **A round longer than 4 questions is cut into batches of 4 in dependency order; the recommended option goes first with "(Recommended)"; the frontier is recomputed after each batch** — fits the tab limit and keeps grilling rounds; rejected: one question per call.
- **Tabs only for questions with clear options; open-ended questions are asked as text** — free-form answers are cleaner in text than via "Other".
- **Branch `feat/<feature>` (`chore/<feature>` for tech-debt), worktree `../<repo>-<feature>`** — worktree next to the repo needs no .gitignore; rejected: `.worktrees/<feature>` inside the repo.
- **`docs/<feature>/` is moved (not copied) into the worktree and committed there; stop if the folder is already committed** — nothing is left in the main checkout; rejected: copy (divergence risk).
- **Before the branch: `spec-check` PASS on spec, slices and tasks; then show branch, path, files and commit message and wait for "ok"** — no unchecked planning artifacts get committed.
- **If the branch or worktree already exists: stop and ask, never overwrite** — protects existing work.
- **First commit message: `docs(<feature>): add spec, slices and tasks`, body lists the files** — matches the repo's conventional commits.
- **`mark-tasks` warns when the current branch is not the feature branch** — keeps execution in the worktree.
- **A tab question is self-contained: material needed for the decision (list, table, diff) is inside the question text, long material in the option `preview` (single-select only; multi-select puts it all in the question text); text before the call counts as not shown. Applies to all tab questions and all "ok" gates, including `spec-branch`** — the user sees only the question window; rejected: moving material to a file with a link.

## Open questions

## Acceptance criteria

- [ ] `spec-write`, `spec-slice`, `spec-tasks` instruct to ask grilling questions via the tabbed-question tool when it is available, and via the text format otherwise.
- [ ] A grilling round of more than 4 questions is asked in batches of 4, recommended option first.
- [ ] Open-ended questions are asked as text, not tabs.
- [ ] Every tab question, including "ok" gates, contains the material for the decision inside the question or its preview, not in text before the call.
- [ ] `skills/spec-driven/spec-branch/SKILL.md` exists and is listed in `.claude-plugin/plugin.json` and the README spec-driven section.
- [ ] `spec-branch` refuses to continue on a `spec-check` FAIL for spec, slices or tasks.
- [ ] `spec-branch` shows branch, worktree path, files and commit message and waits for "ok" before changing anything.
- [ ] After `spec-branch`: branch `feat/<feature>` (`chore/` for tech-debt) is created from the detected default branch, worktree `../<repo>-<feature>` exists, and its first commit is `docs(<feature>): add spec, slices and tasks` with only `docs/<feature>/`.
- [ ] `docs/<feature>/` no longer exists in the main checkout after `spec-branch`.
- [ ] `spec-branch` stops and asks when the branch or worktree already exists, or when `docs/<feature>/` is already committed.
- [ ] `mark-tasks` warns when the current branch is not the feature branch.
- [ ] `version` is bumped in `plugin.json` and `CHANGELOG.md` has an entry; `claude plugin validate .` passes.

## Slices

- [001-grilling-tabs](slices/001-grilling-tabs.md) — tab rule in `spec-write`, `spec-slice`, `spec-tasks`.
- [002-spec-branch-skill](slices/002-spec-branch-skill.md) — new `spec-branch` skill: gate, branch, worktree, first commit.
- [003-pipeline-integration](slices/003-pipeline-integration.md) — `mark-tasks` warning, plugin and README registration, version, CHANGELOG.

