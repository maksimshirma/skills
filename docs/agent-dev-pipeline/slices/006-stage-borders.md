# 006 Stage borders

## Source

- [How it works](../spec.md#how-it-works)
- [Decisions](../spec.md#decisions)

## Aspect boundary

Entry, exit, return and continuation of every stage and the rule for going back. The status machine of tasks is slice 007; the log record of a return is slice 002.

## Summary

Each stage has an entry and an exit that can be checked from artifacts. A defect that comes from an earlier stage stops the work and sends it back to that stage. Work resumes from artifacts (statuses, gate results), never from chat memory.

## Details/contract

| Stage | Entry | Exit | Return |
|---|---|---|---|
| Specification | the user starts a feature | spec, slices, cases and `tasks.json` PASS; the `spec-branch` commit | none |
| Implementation | Specification exit | every task `done`: tests and code reviewed, the user's ok | a defect in spec, slice, case or task goes to Specification |
| Confirmation | every task `done` | reviewed documentation, full review PASS, the user's ok | a code defect goes to Implementation, a spec defect to Specification |
| Retro | the user's request | `retro-run` written | none |

Return rule for a defect found at stage N that comes from stage M<N:
1. Stop the work and log the miss (`stage` = M, `caughtStage` = N).
2. The user confirms the return.
3. Fix the artifact of M and pass the gate of M again.
4. Build the list of everything built on it by the chain spec -> slices -> cases -> tasks -> tests and code -> docs and by references (`task.slice`, `task.cases`, `case.covers`); the user confirms the list. Write it into `docs/<feature>/stale.txt`, one artifact per line, and reset its tasks to `todo`; redo the artifacts, and a line is removed once its artifact is re-checked. `check.mjs` FAILs while the file is not empty.

## Decisions

- **The user confirms every return** — a return rewrites finished work.
- **Stale is a file `stale.txt` with a gate, not a session list** — it survives an interrupted return; rejected: a list kept only in the session.

## Open questions

## Acceptance criteria

- [ ] Entry, exit and return of every stage are recorded in one place.
- [ ] A return is logged with `stage` and `caughtStage`.
- [ ] After a return everything built on the changed artifact is stale.
- [ ] Each stage can resume from artifacts alone.

## Tasks

- T18 — Gate for stale.txt
- T19 — Stage borders in README
