# 005 Test cases

## Source

- [Scope](../spec.md#scope)
- [Decisions](../spec.md#decisions)

## Aspect boundary

Test case files, their format, the numbering of slice criteria, the gate and the skills that write and review cases. Isolation of the review is slice 004; how tasks and tests use cases is slice 007.

## Summary

Each slice gets a file of test cases in a strict format. The agent proposes the cases, the user approves them. Cases are not in the slice, so slice limits do not apply to them and their number is unlimited. Slice criteria are numbered so every case points at the criterion it covers.

## Details/contract

- File: `docs/<feature>/cases/NNN-<aspect>.md`, named like its slice.
- A case is a block: heading `### TC-NNN-<k> <title>`, then these keys in this order, all required: `covers: AC<n>[, ...]`, `level`, `given`, `steps` (an ordered list, one observable action per step, no code), `expected`.
- Slice acceptance criteria are numbered `AC1`, `AC2`...; the slice template changes.
- The gate checks the format, that every criterion has at least one case and that no reference dangles. No line or char limits.
- A case has `level`: `unit`, `integration` or `e2e`; the gate sets no proportions but prints the count of cases per level, so the review sees a skew.
- `tasks.json` gets a field `cases` (e.g. `["TC-001-1"]`); the gate checks that every case belongs to at least one task and that no reference dangles.
- The gate is an extension of `check.mjs` with a new file kind. It requires cases only for features that have a `cases/` folder or numbered `AC<n>` criteria; existing features stay as they are.
- Skills: `spec-cases` writes, `cases-review` reviews.
- Order of the stage: slice -> test cases -> tasks -> branch.

## Decisions

- **The agent proposes, the user approves** — rejected: only the user writes cases.
- **Cases live in separate files, not in the slice** — slice limits would otherwise have to change.

## Open questions

## Acceptance criteria

- [ ] The gate fails on a criterion without a case.
- [ ] The gate fails on a case referencing a missing criterion.
- [ ] The slice template numbers criteria as `AC<n>`.
- [ ] `spec-cases` writes only what the user approved.
- [ ] `cases-review` works from the artifacts and the criteria.

## Tasks

- T12 — Numbered criteria in the slice template
- T13 — Gate for test cases
- T14 — Field cases in tasks.json
- T15 — Skill spec-cases
- T16 — Skill cases-review
- T17 — spec-tasks with cases
- T20 — Release spec-driven additions
