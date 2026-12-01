---
name: review-tests
description: Review of the tests of a task against its slice and test cases by a separate agent with a clean context. Test review phase of the implementation stage, called by `mark-tasks` (tests -> test_review). Use when asked to review tests or a task's test phase has finished.
---

Checks that the tests really verify the cases. It only reviews: it never edits the tests.

## Isolation

The author of an artifact checks it badly, so the review runs in a separate agent with a clean context and gets only the inputs below, never the history of the work.

- Run the review in a subagent, a task or a new session, whichever the agent has. Pass exactly the inputs and the checks of this skill.
- No way to start a clean context: ask the user to open a new session and run `review-tests` there.
- The user refuses: review in place and write `isolation: no` as the last line of the result, so the report says "review without isolation".

## Inputs

- the slice `docs/<feature>/slices/NNN-*.md`;
- the task's cases from `docs/<feature>/cases/NNN-*.md`;
- the diff of the tests.

## What to check

- Every case of the task has a test, found by its id; no case is skipped or merged away.
- Each test follows its case: `given` is the setup, `steps` are performed in order, the assertions match `expected`, the kind of test fits `level` (`covers` too).
- A test would fail on wrong behaviour: no assertion that is always true, no assertion on a mock of the thing under test, no missing assertion, no result copied from the code.
- No test checks behaviour that no case asks for.
- No production code is changed.
- Tests follow the project's conventions (framework, naming, folders).

## Result

PASS or FAIL on the first line, then one line per finding:

```
<artifact>:<place> — <problem>. <what to do>.
```

The last line is `isolation: yes` or `isolation: no`. FAIL when at least one finding blocks the move to the code phase. Show the result to the user as is.
