# 007 Implementation set

## Source

- [Scope](../spec.md#scope)
- [Decisions](../spec.md#decisions)

## Aspect boundary

The new set `implementation`: the orchestrator `mark-tasks`, the phase skills and the status machine. Stage borders are slice 006, review isolation slice 004, cases slice 005.

## Summary

`mark-tasks` moves from `spec-driven` into `implementation` and becomes the orchestrator of one task: tests, test review, code, code review. It keeps the status machine; the status `review` splits into `test_review` and `code_review`, and a return transition is added. Reviews run in a clean context.

## Details/contract

- Skills: `mark-tasks` (orchestrator), `write-tests`, `review-tests`, `write-code`, `review-code`.
- Task cycle: tests -> test review -> code -> code review -> `done` after the user's ok.
- Tasks come from `tasks.json` cut by `spec-tasks`; the slice gate runs before a task starts.
- Statuses: `todo` -> `tests` -> `test_review` -> `code` -> `code_review` -> `done`, plus `blocked`; a return to `todo` from any status serves slice 006; `check.mjs` gets the new list.
- The user's ok is needed after `test_review` and before `done`.
- Before `code`, the tests run and must fail for the right reason; test review compares tests with cases (`covers`, `given`, `steps`, `expected`, `level`).
- The skill name stays `mark-tasks`; only its folder moves; `plugin.json`, README and CHANGELOG are updated.
- A review that returns work is logged as a miss.

## Decisions

- **`mark-tasks` is an orchestrator that calls the phases** — rejected: staying in `spec-driven`, dissolving into independent skills.

## Open questions

## Acceptance criteria

- [ ] `mark-tasks` lives in `implementation` and drives all four phases.
- [ ] The statuses `tests`, `test_review`, `code`, `code_review` exist with a return to `todo`.
- [ ] Code starts only after the tests fail for the right reason and the user's ok.
- [ ] Every review runs by the rule of slice 004.
- [ ] A returned review is logged as a miss.
- [ ] A task starts only when its slice gate passes.

## Tasks

- T21 — Task statuses in the gate
- T22 — mark-tasks as orchestrator
- T23 — Skill write-tests
- T24 — Skill review-tests
- T25 — Skill write-code
- T26 — Skill review-code
- T27 — Release implementation set
