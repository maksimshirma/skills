---
name: spec-tasks
description: Cut a checked slice `docs/<feature>/slices/NNN-*.md` into tasks in `docs/<feature>/tasks.json`. Third stage of the pipeline spec-write -> spec-check -> spec-slice -> spec-tasks -> mark-tasks. Cutting only, no execution. Use when the user asks to break a slice into tasks.
---

Third stage. Input: a slice with PASS from `spec-check`. Output: the slice's tasks in `docs/<feature>/tasks.json` (PASS from `spec-check`) and a filled "Tasks" section in the slice. Tasks are not executed here — that is `mark-tasks`.

## tasks.json schema

```json
{
  "tasks": [
    {
      "id": "T1",
      "title": "Short name",
      "slice": "001-transport.md",
      "goal": "One or two sentences: what changes",
      "criteria": ["Verifiable item", "Another item"],
      "status": "todo",
      "dependsOn": []
    }
  ]
}
```

- `id` — `T<N>`, numbered across the whole feature: new tasks continue from the highest existing number.
- `slice` — file name of the slice the task comes from.
- `goal` — short; all verifiable specifics go to `criteria`.
- `criteria` — verifiable items derived from the slice's "Acceptance criteria" and "Details/contract". Include project checks (tests/typecheck/lint) if its CLAUDE.md defines them.
- `status` — new tasks are always `todo`.
- `dependsOn` — ids of tasks that must be `done` first (may come from other slices).
- No other fields.

## Process

1. **Entry gate.** `spec-check` on the slice (and on spec.md). FAIL or non-empty "Open questions": stop and suggest going back to `spec-slice`.
2. **Proposal.** Read the slice, the spec and, if needed, the project code. Propose the task list as a table: id, title, goal, criteria, dependsOn. A task is a complete verifiable step (can be done, checked and committed on its own); no slice criterion may be left uncovered.
3. **Agreement.** Show coverage: which task closes which slice criterion. Put forks (order, granularity, what to merge) as questions; if there are several, use `mattpocock-skills:grilling`. Write nothing to the file until an explicit "ok" on the list.
4. **Writing.** Append the tasks to `docs/<feature>/tasks.json` (create the file if missing). Do not touch existing tasks. Fill the slice's "Tasks" section: `- T<N> — <title>`.
5. **Check.** `spec-check` on `tasks.json` and on the slice. FAIL: show it, propose a fix, edit with consent.
6. **Summary.** How many tasks were added, which are ready. Next step: `mark-tasks` or cutting the next slice.

## Rules

- A task introduces nothing that is not in the slice. Need something outside the slice — put it into the slice/spec first, with the user's consent.
- Unclear how to split — ask, don't guess.
- Edit or delete existing tasks only when the user explicitly asks.
