---
name: cases-review
description: Review of the Gherkin acceptance scenarios `docs/<feature>/acceptance.feature` against the spec by a separate agent with a clean context. Step after spec-cases of the pipeline spec-write -> spec-check -> spec-review -> spec-cases -> cases-review -> spec-tasks. Use when the user asks to review acceptance scenarios or a spec-cases run has finished.
---

Checks that the scenarios really prove the spec's criteria. The script gate already checked format and coverage; this review looks at meaning. It only reviews: it never edits the scenarios.

## Isolation

The author of an artifact checks it badly, so the review runs in a separate agent with a clean context and gets only the inputs below, never the history of the work.

- Run the review in a subagent, a task or a new session, whichever the agent has. Pass exactly the inputs and the checks of this skill.
- No way to start a clean context: ask the user to open a new session and run `cases-review` there.
- The user refuses: review in place and write `isolation: no` as the last line of the result, so the report says "review without isolation".

## Inputs

- `docs/<feature>/acceptance.feature`;
- the spec `docs/<feature>/spec.md`.

Entry: the feature file has PASS from the gate that `spec-cases` runs. FAIL: stop and send the author back to `spec-cases`.

## What to check

- Each scenario, run as written, would prove the criteria its `@ac<N>` tags claim; `Then` is observable and exact enough to fail on a wrong result.
- Every concrete value a step asserts or sets (names, counts, payloads, document contents) is defined in the spec; a step asserting data the spec does not define invents behaviour.
- Cardinality and identity are exact: "exactly two named items", not "both items".
- The criteria are proved beyond the happy path: errors, boundaries, empty input where the spec names them.
- A behaviour reachable through several entry points has a scenario per entry point, or the spec's "Decisions" say why one is enough.
- Scenarios stay at the system boundary: no internals, no unit-level interactions, no test implementation details.
- `Given`, `When`, `Then` use only what the spec defines; no scenario invents behaviour.
- Entry tags name user-facing entry points that exist for this feature (named in the spec scenarios).
- Scenarios do not contradict the spec or its "Decisions"; no two scenarios check the same thing without a reason.

## Result

PASS or FAIL on the first line, then one line per finding:

```
<artifact>:<place> — <problem>. <what to do>.
```

The last line is `isolation: yes` or `isolation: no`. Each finding names its class, and for every class all its instances in the file are listed, not only the first found. FAIL when at least one finding blocks the move to `spec-tasks`. Show the result to the user as is; fixes go back through `spec-cases`.
