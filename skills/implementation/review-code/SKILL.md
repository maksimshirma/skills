---
name: review-code
description: Review of the code of a task against its slice and tests by a separate agent with a clean context. Code review phase of the implementation stage, called by `mark-tasks` (code -> code_review). Use when asked to review the code of a task or the code phase has finished.
---

Checks the code against what was agreed. It only reviews: it never edits the code.

## Isolation

The author of an artifact checks it badly, so the review runs in a separate agent with a clean context and gets only the inputs below, never the history of the work.

- Run the review in a subagent, a task or a new session, whichever the agent has. Pass exactly the inputs and the checks of this skill.
- No way to start a clean context: ask the user to open a new session and run `review-code` there.
- The user refuses: review in place and write `isolation: no` as the last line of the result, so the report says "review without isolation".

## Inputs

- the slice `docs/<feature>/slices/NNN-*.md`;
- the tests of the task;
- the diff of the code;
- the project's instruction files (`CLAUDE.md`, `AGENTS.md`, ...).

## What to check

- The code does the task's `goal` and meets its `criteria`; it matches the slice's contract and "Decisions".
- The tests pass and were not changed to fit the code.
- Nothing is done outside the slice: no extra features, no unrelated refactoring.
- The code follows the project's conventions and instruction files.
- Errors at the boundaries are handled; no secrets, no obvious security problem, no dead or duplicated code introduced.
- A result that the agent was surely confident about still has to be correct: check the logic, not the explanation.

## Result

PASS or FAIL on the first line, then one line per finding:

```
<artifact>:<place> — <problem>. <what to do>.
```

The last line is `isolation: yes` or `isolation: no`. FAIL when at least one finding blocks `done`. Show the result to the user as is.
