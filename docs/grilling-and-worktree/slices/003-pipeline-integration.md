# 003 Pipeline integration

## Source

- [Scope](../spec.md#scope)
- [Acceptance criteria](../spec.md#acceptance-criteria)

## Aspect boundary

Everything around the two new behaviours: the `mark-tasks` branch warning, registration of `spec-branch`, README, version and CHANGELOG. The skills' own content is 001 and 002.

## Summary

`spec-branch` becomes a pipeline step between `spec-tasks` and `mark-tasks`, and is shipped as a release. `mark-tasks` warns when the current branch is not the feature branch.

## Details/contract

- `.claude-plugin/plugin.json`: add `./skills/spec-driven/spec-branch` to `skills`, bump `version`.
- README spec-driven section: pipeline line and skills table include `spec-branch`.
- `CHANGELOG.md`: entry for the release.
- `mark-tasks`: reads spec "Type", expects `feat/<feature>` or `chore/<feature>`; warns once in Overview, no block.

## Decisions

- **Version 0.2.0** — new skill is a minor change; rejected: 0.1.1.
- **`mark-tasks` derives the expected branch from the spec "Type" (`feat/` for feature, `chore/` for tech-debt)** — exact match; rejected: accepting either prefix.
- **The warning is shown once, in the Overview step, before the first pick** — not noisy.

## Open questions



## Acceptance criteria

- [ ] `spec-branch` is listed in `plugin.json` `skills` and in the README table and pipeline line.
- [ ] `version` is bumped and `CHANGELOG.md` has an entry covering both changes.
- [ ] `mark-tasks` warns, without blocking, when the current branch is not the feature branch.
- [ ] `claude plugin validate .` passes.

## Tasks

- T3 — mark-tasks branch warning
- T4 — Register and release
