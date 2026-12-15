---
name: spec-tasks
description: Cut a checked vertical feature `docs/<feature>/` into tasks in `docs/<feature>/tasks.json` on the agent's own — the human thinking ended at the spec and the Gherkin acceptance scenarios. Step after cases-review of the pipeline spec-write -> spec-check -> spec-review -> spec-cases -> cases-review -> spec-tasks -> spec-branch -> mark-tasks. Cutting only, no execution. Use when the user asks to break a feature into tasks.
---

Stage after `cases-review`: the feature is handed to the agent. Input: `spec.md` and `acceptance.feature` with PASS from `spec-check` (a tech-debt feature may have no feature file). Output: the tasks in `docs/<feature>/tasks.json` (PASS from `spec-check`). Tasks are not executed here — that is `mark-tasks`.

The agent cuts the tasks on its own; the user is asked only when something cannot be decided from the artifacts.

## tasks.json schema

```json
{
  "tasks": [
    {
      "id": "T1",
      "title": "Acceptance tests",
      "kind": "acceptance",
      "goal": "Translate the Gherkin scenarios into executable acceptance tests, run red",
      "criteria": ["Every scenario has a test, red for the missing behaviour"],
      "status": "todo",
      "dependsOn": []
    },
    {
      "id": "T2",
      "title": "Short name",
      "goal": "One or two sentences: what changes",
      "criteria": ["Verifiable item", "Another item"],
      "status": "todo",
      "dependsOn": ["T1"],
      "scenarios": ["s1", "s3"]
    }
  ]
}
```

- `id` — `T<N>`, numbered across the whole feature: new tasks continue from the highest existing number.
- `kind` — `acceptance` only. A feature with `acceptance.feature` gets exactly one acceptance task, first, with empty `dependsOn`; every other task depends on it directly or through the chain. It is executed by `write-acceptance`, not `implement-task`.
- `goal` — short; all verifiable specifics go to `criteria`.
- `criteria` — verifiable items derived from the spec's acceptance criteria, phrased as an actor and an observable result. Include project checks (tests/typecheck/lint) if its CLAUDE.md defines them.
- `status` — new tasks are always `todo`.
- `dependsOn` — ids of tasks that must be `done` first.
- `scenarios` — optional; the `@s<N>` ids of the scenarios the task proves. Every scenario belongs to at least one non-acceptance task; `spec-check` fails otherwise. Absent for features without a feature file.
- No other fields.

Tasks stay vertical: each is a verifiable piece of the behaviour (an actor and an observable result), not a horizontal layer. One layer-shaped task is allowed only when it builds the base the rest stands on.

## Process

1. **Entry gate.** `spec-check` on spec.md, `acceptance.feature` (when it exists) and `tasks.json` if the file exists. FAIL or non-empty "Open questions": stop and suggest going back to the stage that owns the file.
2. **Cut.** Read the spec, the scenarios and, if needed, the project code. First the acceptance task, then tasks so that each is a complete verifiable step (can be done, checked and committed on its own); no criterion and no scenario may be left uncovered.
3. **Writing.** Append the tasks to `docs/<feature>/tasks.json` (create the file if missing). Do not touch existing tasks.
4. **Check.** `spec-check` on `tasks.json`. FAIL: fix and check again.
5. **Summary.** How many tasks were added, which are ready, the coverage of criteria and scenarios. Next step: `spec-branch` (the handoff commit) — or more scenarios via `spec-cases` when a gap was found.

## Rules

- A task introduces nothing that is not in the spec or the scenarios. Need something outside — put it into the spec first, with the user's consent.
- Unclear how to split — ask, don't guess.
- Edit or delete existing tasks only when the user explicitly asks.
