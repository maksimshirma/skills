---
name: spec-tasks
description: Cut a checked slice `docs/<feature>/slices/NNN-*.md` into tasks in `docs/<feature>/tasks.json`. Third stage of the pipeline spec-write -> spec-check -> spec-review -> spec-slice -> spec-cases -> cases-review -> spec-tasks -> spec-branch -> mark-tasks. Cutting only, no execution. Use when the user asks to break a slice into tasks.
---

Stage after `spec-cases`: order slice -> test cases -> tasks -> branch. Input: a slice with PASS from `spec-check` (and its cases file with PASS when the slice has numbered criteria). Output: the slice's tasks in `docs/<feature>/tasks.json` (PASS from `spec-check`) and a filled "Tasks" section in the slice. Tasks are not executed here — that is `mark-tasks`.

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
      "dependsOn": [],
      "cases": ["TC-001-1"]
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
- `cases` — optional; ids of the test cases (`TC-NNN-<k>`) of the slice that the task proves. Every case of the slice belongs to at least one task; `spec-check` fails otherwise. Absent for slices without cases.
- No other fields.

## Asking questions

When a step runs grilling or asks for an "ok" and `AskUserQuestion` is in your tool list, ask through it; otherwise use the text format of `mattpocock-skills:grilling`.

- Tabs only for questions with clear options; open-ended questions are asked as text.
- A round of more than 4 questions goes in batches of 4 in dependency order; recompute the frontier after each batch.
- Recommended option first, labelled "(Recommended)".
- A tab question is self-contained: everything needed to decide (list, table, diff) is inside the question text, long material in the option `preview` (single-select only; in multi-select all of it goes into the question text). Text before the call is not shown to the user. This covers "ok" gates too.

## Process

1. **Entry gate.** `spec-check` on the slice, on spec.md and, when the slice has numbered criteria, on its cases file `cases/NNN-*.md`. FAIL or non-empty "Open questions": stop and suggest going back to `spec-slice`.
2. **Proposal.** Read the slice, the spec and, if needed, the project code. Propose the task list as a table: id, title, goal, criteria, dependsOn, cases. A task is a complete verifiable step (can be done, checked and committed on its own); no slice criterion and no case may be left uncovered.
3. **Agreement.** Show coverage: which task closes which slice criterion and carries which case. Put forks (order, granularity, what to merge) as questions; if there are several, use `mattpocock-skills:grilling`. Write nothing to the file until an explicit "ok" on the list.
4. **Writing.** Append the tasks to `docs/<feature>/tasks.json` (create the file if missing). Do not touch existing tasks. Fill the slice's "Tasks" section: `- T<N> — <title>`.
5. **Check.** `spec-check` on `tasks.json` and on the slice. FAIL: show it, propose a fix, edit with consent.
6. **Summary.** How many tasks were added, which are ready. Next step: `mark-tasks` or cutting the next slice.

## Rules

- A task introduces nothing that is not in the slice. Need something outside the slice — put it into the slice/spec first, with the user's consent.
- Unclear how to split — ask, don't guess.
- Edit or delete existing tasks only when the user explicitly asks.
