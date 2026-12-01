# 008 Confirmation set

## Source

- [Scope](../spec.md#scope)
- [Decisions](../spec.md#decisions)

## Aspect boundary

The new set `confirmation`: documentation, documentation review and full review. The border to Implementation is slice 006, review isolation slice 004.

## Summary

After every task is `done`, the feature is documented, the documentation is reviewed and the whole result gets a full review. Reviews run in a clean context. The stage ends with the user's ok, and the last skill suggests starting `retro`.

## Details/contract

- Skills: `write-docs`, `review-docs`, `review-feature` (the full review).
- Documentation is an update of the project's own docs (README, docs, API, CHANGELOG, code comments) by the project's conventions; without conventions the skill asks the user; no new files in `docs/<feature>/`.
- The user's ok is needed after the documentation and after the full review.
- Entry: every task `done`. Exit: reviewed documentation, full review PASS, the user's ok.
- The full review checks: every acceptance criterion of the spec and slices is met, with evidence (test, command, place in code); every case has a test and the tests are green; project checks (tests, typecheck, lint) are green; the documentation matches the code; no `stale.txt`, no open questions, every task `done`; the diff holds nothing outside the slices. Checks beyond these belong to the project's own instructions.
- The review ends with a report that lists every check with its result and evidence as links to the spec provision and to the code (`file:line`), a test or a command output, so the user can verify each one; a check without evidence counts as not done.
- A code defect goes back to Implementation, a spec defect to Specification (slice 006).
- A returned review is logged as a miss.

## Decisions

- **Confirmation is a set of its own** — rejected: keeping it inside `implementation`.

## Open questions

## Acceptance criteria

- [ ] The set has documentation, documentation review and full review skills.
- [ ] Both reviews run by the rule of slice 004.
- [ ] The full review ends with a report of every check, each with a link to the spec and to the evidence.
- [ ] The stage ends only with the user's ok.
- [ ] The last skill suggests `retro`.

## Tasks

- T28 — Skill write-docs
- T29 — Skill review-docs
- T30 — Skill review-feature
- T31 — Release confirmation set
