---
name: implement-task
description: Write the code of one task until the feature's acceptance tests pass, adding the agent's own unit/integration tests, within the freedom map. Implement phase of the implementation stage, called by `mark-tasks` (todo -> implement) for every task without `kind: acceptance`. Use when asked to implement a task.
---

Implements exactly one task: its `goal` and `criteria`, within the feature's spec, so that the acceptance tests written by `write-acceptance` pass. Unit and integration design below the acceptance level is the agent's own tool here.

## Freedom map

`freedom-map.yml` in the project root says which modules the agent may change without the engineer:

```yaml
green:   # full freedom
  - src/ui/**
yellow:  # freedom while the acceptance tests are green
  - src/domain/**
red:     # engineer approval required
  - src/**/migrations/**
  - infra/**
```

Paths are gitignore-style globs; a path listed in no zone counts as red. The file is missing: propose creating it to the user, never create it silently; until it exists treat every path as green and say so in the report. Changing the map itself needs the user's ok.

`canonical: <path>` in the same file (optional, set by the user) names the project's reference: one or two real vertical features that passed this pipeline and live under acceptance tests. Read it before implementing and write new code in its form — decreasing abstraction, stepdown; a fork where the reference form and the task pull apart: stop and ask. The zones check FAILs when the path stops existing.

An approval is an artifact, not chat memory. A user-approved touch of a red or unlisted path (the map included) is recorded in `docs/<feature>/approvals.txt`, one line: `path — reason — approved by <name>, YYYY-MM-DD` (name and date said by the user). Removing the line revokes the approval.

## Inputs

- the task from `docs/<feature>/tasks.json`;
- the spec and, for the task's `scenarios`, their Gherkin definitions in `acceptance.feature`;
- the acceptance tests: the files listed in `docs/<feature>/acceptance-tests.txt`;
- the freedom map (zones and the `canonical:` reference, when set) and the project's instruction files and conventions.

## Process

1. **Read.** The task, the spec, the task's scenarios, the acceptance tests. Run them once to see them red; a test that is already green before any code of the task exists: stop and ask the user — the behaviour exists or the test checks nothing.
2. **Implement.** The smallest change that does the task's `goal` and meets its `criteria`, following the project's conventions. Add unit and integration tests of your own where they pay off.
3. **Run.** The acceptance tests, then the project's checks (the whole test suite, typecheck, lint). Fix failures in the code, within the task.
4. **Freedom map.** Run the zones check of this set's gate script from the project root: `node <mark-tasks skill folder>/scripts/check.mjs zones docs/<feature>` (`--base $(git merge-base HEAD <default branch>)` when work is already committed). It lists every changed file with its zone and FAILs on a red or unlisted path without an approvals.txt line. On FAIL: show the user the list — an approved touch gets its approvals.txt line, then re-run; otherwise take the change back.
5. **Report.** What changed (files and why); the green run of the acceptance tests; the zones output of the gate script, approved files marked with their approvals.txt lines. A run that answers the findings of a review round records them under the last `## Round` in `docs/<feature>/reviews/<task-id>.md`: `Fixes (implement-task):` and one `<place> — <what changed>` line per finding.

## Rules

- Never weaken, rewrite or delete an acceptance test to make it pass. A test that looks wrong: stop, tell the user; `mark-tasks` handles the return.
- Do exactly the task: nothing outside the feature's scope, no unrelated refactoring, no new requirements.
- A fork the spec and the scenarios do not resolve: stop and ask. If the answer is significant, propose recording it in the spec's "Decisions".
- An external blocker: stop with an explanation; do not guess past it.
- Commit only when the user asks.
