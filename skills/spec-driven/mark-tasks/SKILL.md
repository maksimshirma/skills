---
name: mark-tasks
description: Execute a feature's tasks from `docs/<feature>/tasks.json` — pick a ready task, gate on its slice, implement, review with the user, move statuses. Last stage of the pipeline spec-write -> spec-check -> spec-slice -> spec-tasks -> mark-tasks. Use when asked to work through a feature's tasks, "pick up the next task", "what's the task status", "do T3".
---

Drives execution of tasks cut by `spec-tasks`. No helpers: the agent edits statuses directly in `docs/<feature>/tasks.json`; `spec-check` validates the file.

If `<feature>` is not named, ask (suggest the folders under `docs/` that have a `tasks.json`).

## Schema

See `spec-tasks`: `{ id, title, slice, goal, criteria, status, dependsOn }`. This skill never changes task content (`title`, `goal`, `criteria`, `dependsOn`) — only `status`. A content change is proposed to the user and applied after their "ok".

## Statuses

```
todo -> in_progress -> review -> done
 ^          |            |
 |          v            v
 +------ blocked <-------+   (blocked from todo/in_progress/review; exits only to todo)
```

- **todo** — not started.
- **ready** — not stored. Computed: `todo` + all `dependsOn` are `done`. `spec-check` on tasks.json prints the list.
- **in_progress** — being implemented. One task at a time unless the user says otherwise.
- **review** — implementation done, being checked with the user.
- **done** — terminal, only after the user's "ok".
- **blocked** — cannot proceed; tell the user the reason (do not store it in JSON).

Any other transition is forbidden. Run `spec-check` on tasks.json after every status edit.

## Loop

1. **Overview.** `spec-check` on `docs/<feature>/tasks.json`: status summary and ready list. If something is `in_progress`/`review`, continue it first.
   Branch check, once per session, before the first pick: read the spec "Type"; expected branch is `feat/<feature>` for `feature`, `chore/<feature>` for `tech-debt`. If `git branch --show-current` differs, warn the user (suggest a worktree made by `spec-branch`) and continue; never block.
2. **Pick.** If the user named a task, take it (if it is not ready, explain why). Otherwise propose the first ready task and wait for consent.
3. **Slice gate.** `spec-check` on the task's slice (`slices/<slice>`). FAIL or non-empty "Open questions": task -> `blocked`, show the reason, suggest closing the questions via `spec-slice`. Stop here.
4. **Start.** `todo -> in_progress`.
5. **Implement.** Do exactly the task's `goal` and `criteria` within the slice, following the project's CLAUDE.md. The slice and spec are the source of truth. Hit a fork the slice and spec don't resolve — stop and ask; if the answer is significant, propose recording it in the slice's "Decisions". External blocker — `in_progress -> blocked` with an explanation; don't guess past it.
6. **Checks.** Tests/typecheck/lint per project conventions. Red — fix within the task or block with an explanation.
7. **Review.** `in_progress -> review`. Show the user the diff and a check-off: each `criteria` item — met / not met, and the evidence (test, command, place in code).
8. **Done.** Only after an explicit "ok": `review -> done`. If there are remarks, fix them while the status stays `review`, then repeat steps 6–7.
9. **Next.** `spec-check` on tasks.json again: finishing a task may make new tasks ready. Propose the next one. Stop when ready and `in_progress` are empty or the user says stop.

## Rules

- Never invent task content. Unclear `goal`/`criteria` — ask the user.
- Never move a task to `done` without the user's "ok".
- Never start a task whose slice fails `spec-check`.
- Commit only when the user asks (or the project's CLAUDE.md says so).
