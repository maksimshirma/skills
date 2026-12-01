---
name: write-code
description: Write the code of one task until its approved tests pass. Code phase of the implementation stage, called by `mark-tasks` (test_review -> code). Use when asked to implement a task whose tests are written and approved.
---

Implements exactly one task: its `goal` and `criteria`, within its slice, so that the approved tests pass.

## Inputs

- the task from `docs/<feature>/tasks.json`;
- the slice and the spec it refines; they are the source of truth;
- the approved tests of the task;
- the project's instruction files and conventions.

## Process

1. **Read.** The task, the slice (contract and decisions), the tests. Run the tests once to see them red.
2. **Implement.** Write the smallest change that does the task's `goal` and meets its `criteria`, following the project's conventions.
3. **Run.** The task's tests, then the project's checks (the whole test suite, typecheck, lint). Fix failures in the code, within the task.
4. **Report.** What changed (files and why), the results of the tests and the checks.

## Rules

- Never change the approved tests to make them pass. A test that looks wrong: stop, tell the user and let `mark-tasks` handle the return.
- Do exactly the task: nothing outside the slice, no unrelated refactoring, no new requirements.
- A fork the slice and the spec do not resolve: stop and ask. If the answer is significant, propose recording it in the slice's "Decisions".
- An external blocker: stop with an explanation; do not guess past it.
- Commit only when the user asks.
