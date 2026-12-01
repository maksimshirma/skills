# 004 Review isolation

## Source

- [Scope](../spec.md#scope)
- [Decisions](../spec.md#decisions)

## Aspect boundary

The split of `spec-check` and `spec-review` and the isolation rule for every review of the pipeline. Content of cases is slice 005, code and test review phases are slice 007.

## Summary

`spec-check` becomes a script gate only. The semantic review moves to the new `spec-review`. Every review (spec, cases, tests, code, documentation, full) runs in a separate agent with a clean context and gets only the artifacts and the criteria, never the work history.

## Details/contract

- `spec-check`: runs `check.mjs`, answers PASS or FAIL, no semantic judgement.
- `spec-review`: semantic review of the spec against its template and the project.
- Inputs (artifacts and criteria only, listed in each review skill): `spec-review` the spec, its template, project instruction files; `cases-review` the slice, the cases file, the spec; tests review the slice, cases, tests diff; code review the slice, tests, code diff, instruction files; documentation review the documentation and code; full review the spec, slices, cases, the whole diff.
- Output: PASS or FAIL, then one line per finding `<artifact>:<place> — <problem>. <what to do>.`, last line `isolation: yes` or `isolation: no`. FAIL when a finding blocks the move.
- `spec-check`'s SKILL.md and the README lose the semantic review.
- Hand-over is prose in each review `SKILL.md`: run the review in a separate agent with a clean context (subagent, task, new session) and pass only the listed inputs; the agent picks the means it has.
- Isolation: a subagent when the agent can spawn one; otherwise the skill asks the user to run the review in a new session.
- If the user refuses, the review runs in place and the report is marked "review without isolation".

## Decisions

- **Every review gets only artifacts and criteria, no work history** — the author of an artifact checks it badly.
- **Fallback: a new session, then review in place with a mark** — rejected: silently reviewing in place.

## Open questions

## Acceptance criteria

- [ ] `spec-check` runs only the script.
- [ ] `spec-review` exists and reviews the spec from artifacts and criteria only.
- [ ] Every review skill states its isolation rule and the fallback.
- [ ] A review without isolation is marked in its report.

## Tasks

- T10 — spec-check as script gate
- T11 — Skill spec-review
