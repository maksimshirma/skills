---
name: cases-review
description: Review of the test cases `docs/<feature>/cases/NNN-*.md` against their slice and the spec by a separate agent with a clean context. Step after spec-cases of the pipeline spec-slice -> spec-cases -> cases-review -> spec-tasks. Use when the user asks to review test cases or a spec-cases run has finished.
---

Checks that the cases really prove the slice's criteria. The script gate already checked format and coverage; this review looks at meaning. It only reviews: it never edits the cases.

## Isolation

The author of an artifact checks it badly, so the review runs in a separate agent with a clean context and gets only the inputs below, never the history of the work.

- Run the review in a subagent, a task or a new session, whichever the agent has. Pass exactly the inputs and the checks of this skill.
- No way to start a clean context: ask the user to open a new session and run `cases-review` there.
- The user refuses: review in place and write `isolation: no` as the last line of the result, so the report says "review without isolation".

## Inputs

- the slice `docs/<feature>/slices/NNN-*.md`;
- its cases file `docs/<feature>/cases/NNN-*.md`;
- the spec `docs/<feature>/spec.md`.

Entry: the cases file has PASS from the gate that `spec-cases` runs. FAIL: stop and send the author back to `spec-cases`.

## What to check

- Each case, run as written, would prove the criterion it covers; `expected` is observable and exact enough to fail on a wrong result.
- The criteria are covered beyond the happy path: errors, boundaries, empty input where the slice's contract names them.
- `given`, `steps` and `expected` use only what the slice and the spec define; no case invents behaviour.
- `level` fits the case (`unit`, `integration` or `e2e`); the per-level counts of the gate output show no odd skew.
- Cases do not contradict the slice, its "Decisions" or the spec.
- No two cases check the same thing without a reason.

## Result

PASS or FAIL on the first line, then one line per finding:

```
<artifact>:<place> — <problem>. <what to do>.
```

The last line is `isolation: yes` or `isolation: no`. FAIL when at least one finding blocks the move to `spec-tasks`. Show the result to the user as is; fixes go back through `spec-cases`.
