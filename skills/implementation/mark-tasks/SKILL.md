---
name: mark-tasks
description: Orchestrator of the implementation stage. Execute a feature's tasks from `docs/<feature>/tasks.json` — pick a ready task and drive it through tests, test review, code and code review, with the user's ok after the test review and before done. Last stage of the pipeline spec-write -> spec-review -> spec-slice -> spec-cases -> spec-tasks -> spec-branch -> mark-tasks. Use when asked to work through a feature's tasks, "pick up the next task", "what's the task status", "do T3".
---

Drives execution of tasks cut by `spec-tasks`. The agent edits statuses directly in `docs/<feature>/tasks.json`; the gate script validates the file. The phases are done by `write-tests`, `review-tests`, `write-code`, `review-code`.

If `<feature>` is not named, ask (suggest the folders under `docs/` that have a `tasks.json`).

## Script

`scripts/check.mjs` in this skill's folder is the gate (Node, no dependencies). Run from the project root:

```bash
node <skill folder>/scripts/check.mjs docs/<feature>/tasks.json
node <skill folder>/scripts/check.mjs docs/<feature>/slices/NNN-*.md
```

It prints the status summary and the list of ready tasks. It FAILs while `docs/<feature>/stale.txt` is not empty.

## Schema

See `spec-tasks`: `{ id, title, slice, goal, criteria, status, dependsOn }` and the optional `cases`. This skill never changes task content (`title`, `goal`, `criteria`, `dependsOn`, `cases`), only `status`. A content change is proposed to the user and applied after their "ok".

## Statuses

```
todo -> tests -> test_review -> code -> code_review -> done
```

- **todo** — not started.
- **ready** — not stored. Computed: `todo` and all `dependsOn` are `done`.
- **tests** — tests are written from the task's cases (`write-tests`).
- **test_review** — the tests are reviewed (`review-tests`) and approved by the user.
- **code** — the code is written until the approved tests pass (`write-code`).
- **code_review** — the code is reviewed (`review-code`) and checked with the user.
- **done** — terminal, only after the user's "ok".
- **blocked** — cannot proceed; tell the user the reason (do not store it in JSON). Reachable from any status, exits only to `todo`.
- A return to `todo` from any status serves the return rule below.

Every other transition is forbidden. One task at a time unless the user says otherwise. Run the script on tasks.json after every status edit.

## Loop

1. **Overview.** Run the script on `tasks.json`: status summary and ready list. A non-empty `stale.txt` is handled first (see Return). A task in `tests`...`code_review` is continued first, from its status, not from memory.
   Branch check, once per session, before the first pick: read the spec "Type"; the expected branch is `feat/<feature>` for `feature`, `chore/<feature>` for `tech-debt`. If `git branch --show-current` differs, warn the user (suggest a worktree made by `spec-branch`) and continue; never block.
2. **Pick.** If the user named a task, take it (if it is not ready, explain why). Otherwise propose the first ready task and wait for consent.
3. **Slice gate.** Run the script on the task's slice (`slices/<slice>`) and, when the task has `cases`, on `cases/<slice>`. FAIL or non-empty "Open questions": task -> `blocked`, show the reason, suggest closing the questions via `spec-slice`. Stop here.
4. **Tests.** `todo -> tests`. Run `write-tests` for the task's cases. Then the red check: run the tests; they must fail for the right reason (the behaviour is missing), not because of a syntax or import error. Tests that already pass test nothing or the behaviour exists: stop and ask the user.
5. **Test review.** `tests -> test_review`. Run `review-tests` in a clean context. FAIL: back to `tests`, fix, check red again, review again. PASS: show the user the tests, the red run and the review result and ask for an "ok". Remarks: fix and repeat. No code before this "ok".
6. **Code.** `test_review -> code`. Run `write-code`: exactly the task's `goal` and `criteria` within the slice, following the project's instruction files. Run the project's checks (tests, typecheck, lint). Red: fix within the task or block with an explanation. A fork the slice and spec do not resolve: stop and ask; if the answer is significant, propose recording it in the slice's "Decisions". An external blocker: `blocked`, do not guess past it.
7. **Code review.** `code -> code_review`. Run `review-code` in a clean context. FAIL: back to `code`, fix, check, review again.
8. **Done.** Show the user the diff and a check-off: each `criteria` item met or not met, with the evidence (test, command, place in code), and the review results. Only after an explicit "ok": `code_review -> done`. Remarks: fix them while the status stays `code_review`, then repeat steps 6-8.
9. **Next.** Run the script again: finishing a task may make new tasks ready. Propose the next one. Stop when ready and started tasks are empty or the user says stop.

## Return

A defect found while working that comes from an earlier stage (a gap in the spec, an unclear slice, a wrong case, a badly cut task):

1. Stop the work on the task and tell the user what was found and where it comes from.
2. Ask the user to confirm the return. Nothing is changed before the "ok".
3. Fix the earlier artifact with the skill that owns it (`spec-write`, `spec-slice`, `spec-cases`, `spec-tasks`) and pass its gate again.
4. Build the list of everything built on it by the chain spec -> slices -> cases -> tasks -> tests and code -> docs and by references (`task.slice`, `task.cases`, `case.covers`). The user confirms the list.
5. Write the list into `docs/<feature>/stale.txt`, one artifact per line, and reset the tasks on it to `todo`.
6. Re-check and redo the artifacts; remove a line once its artifact is re-checked. The gate FAILs until the file is empty.

## Rules

- Never invent task content. Unclear `goal` or `criteria`: ask the user.
- Never move a task to `done` without the user's "ok", and never start `code` without the user's "ok" on the test review.
- Never start a task whose slice fails the gate.
- Reviews run by the rules of their skills, in a clean context.
- Commit only when the user asks (or the project's instruction files say so).
