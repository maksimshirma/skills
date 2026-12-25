---
name: mark-tasks
description: Orchestrator of the implementation stage. Execute a feature's tasks from `docs/<feature>/tasks.json` — pick a ready task, run the acceptance task (`kind: acceptance`) through write-acceptance with its human gate, then the rest through implementation and review, with the user's ok before done. Last stage of the pipeline spec-write -> spec-check -> spec-review -> spec-cases -> cases-review -> spec-tasks -> spec-branch -> mark-tasks. Use when asked to work through a feature's tasks, "pick up the next task", "what's the task status", "do T3".
---

Drives execution of tasks cut by `spec-tasks`. The agent edits statuses directly in `docs/<feature>/tasks.json`; the gate script validates the file. The acceptance task is done by `write-acceptance`; every other task by `implement-task` and `review-task`. The acceptance tests are the completion criteria the code must meet.

If `<feature>` is not named, ask (suggest the folders under `docs/` that have a `tasks.json`).

## Script

`scripts/check.mjs` in this skill's folder is the gate (Node, no dependencies). Run from the project root:

```bash
node <skill folder>/scripts/check.mjs docs/<feature>/tasks.json
```

It prints the status summary and the list of ready tasks. It FAILs while `docs/<feature>/stale.txt` is not empty.

The same script also gates the freedom map: `node <skill folder>/scripts/check.mjs zones docs/<feature>` (`--base <rev>` to cover committed work) sorts the changed files by zone and FAILs on a red or unlisted path without a line in `docs/<feature>/approvals.txt`, and on a `canonical:` reference that stopped existing. `implement-task` runs it before reporting, `review-task` before its verdict.

## Schema

See `spec-tasks`: `{ id, title, goal, criteria, status, dependsOn }` plus the optional `kind: "acceptance"` and `scenarios`. This skill never changes task content (`title`, `kind`, `goal`, `criteria`, `dependsOn`, `scenarios`), only `status`. A content change is proposed to the user and applied after their "ok".

## Statuses

```
todo -> implement -> review -> done
```

- **todo** — not started.
- **ready** — not stored. Computed: `todo` and all `dependsOn` are `done`.
- **implement** — for the acceptance task: the tests are written and red (`write-acceptance`); for any other task: the code is written until the acceptance tests pass (`implement-task`).
- **review** — the work is reviewed (`review-task`) in a clean context.
- **done** — terminal, only after the user's "ok".
- **blocked** — cannot proceed; tell the user the reason (do not store it in JSON). Reachable from any status, exits only to `todo`.
- A return to `todo` from any status serves the return rule below.

Every other transition is forbidden. One task at a time unless the user says otherwise. Run the script on tasks.json after every status edit.

## Loop

1. **Overview.** Run the script on `tasks.json`: status summary and ready list. A non-empty `stale.txt` is handled first (see Return). A task in `implement`...`review` is continued first, from its status, not from memory.
   Branch check, once per session, before the first pick: read the spec "Type"; the expected branch is `feat/<feature>` for `feature`, `chore/<feature>` for `tech-debt`. If `git branch --show-current` differs, warn the user (suggest a worktree made by `spec-branch`) and continue; never block.
2. **Pick.** If the user named a task, take it (if it is not ready, explain why). Otherwise propose the first ready task and wait for consent.
3. **Gate.** Run the script on `docs/<feature>/spec.md`, on `acceptance.feature` (when it exists) and on `acceptance-tests.txt` (when it exists). FAIL or non-empty "Open questions": task -> `blocked`, show the reason, suggest the stage that owns the file. Stop here.
4. **Implement.** `todo -> implement`. A task with `kind: acceptance` runs `write-acceptance`: the tests and their red run end with the mandatory human gate — the user verifies the tests are correct before anything continues. Any other task runs `implement-task`. The stop conditions of both (a scenario that already passes, a red-zone touch without approval, a fork) end the phase: the task goes to `blocked` or into the return flow, by the skill's rules.
5. **Review.** `implement -> review`. Run `review-task` in a clean context; it gets the task's review log `docs/<feature>/reviews/<task-id>.md` with the earlier rounds. FAIL: back to `implement`, fix — the fixing skill records the fixes under the last `## Round` in the log — and review again.
6. **Done.** Show the user the diff and a check-off: each `criteria` item met or not met, with the evidence (acceptance test, command, place in code), the red and green runs, and the review result. Only after an explicit "ok": `review -> done`. Remarks: fix them (the task returns to `implement`), then repeat steps 5-6.
7. **Next.** Run the script again: finishing a task may make new tasks ready. Propose the next one. Stop when ready and started tasks are empty or the user says stop.

## Return

A defect found while working that comes from an earlier stage (a gap in the spec, a wrong scenario, a badly cut task), or an approved acceptance test that must change (the behaviour changed):

1. Stop the work on the task and tell the user what was found and where it comes from.
2. Ask the user to confirm the return. Nothing is changed before the "ok".
3. Fix the earlier artifact with the skill that owns it (`spec-write`, `spec-cases`, `spec-tasks`) and pass its gate again. An executable acceptance test is fixed by `write-acceptance` rules only with the user in the loop.
4. Build the list of everything built on it by the chain spec -> acceptance scenarios -> acceptance tests -> tasks -> code -> docs and by references (`task.scenarios`, `@ac<N>` tags, the lines of `acceptance-tests.txt`). The user confirms the list.
5. Write the list into `docs/<feature>/stale.txt`, one artifact per line, and reset the tasks on it to `todo`.
6. Re-check and redo the artifacts; remove a line once its artifact is re-checked. The gate FAILs until the file is empty.

## Rules

- Never invent task content. Unclear `goal` or `criteria`: ask the user.
- Never move a task to `done` without the user's "ok"; never continue the feature past the acceptance task without the user's "ok" on the tests.
- Never start a task whose feature fails the gate.
- Reviews run by the rules of their skills, in a clean context.
- Commit only when the user asks (or the project's instruction files say so).
