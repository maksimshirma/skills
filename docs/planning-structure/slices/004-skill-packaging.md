# 004 Skill packaging

## Source

- [Scope](../spec.md#scope)
- [Decisions](../spec.md#decisions)
- [Acceptance criteria](../spec.md#acceptance-criteria)

## Aspect boundary

Where the skill lives in the repo and how it is released. Behaviour is 001-003. Edits of the user's vault (`Projects/CLAUDE.md`, `week-plan.md`) are done and are not part of the release.

## Summary

One skill `create-structure` in the new set `planning`, written in English like the rest of the repo. It is registered in the plugin and the README, and released with a version bump and a changelog entry.

## Details/contract

- Path: `skills/planning/create-structure/SKILL.md`, bundled assets next to it (`scripts/` in Node without dependencies: the planner script from 002).
- Add `./skills/planning/create-structure` to `skills` in `.claude-plugin/plugin.json`.
- README: a row in the sets table and a `planning` section.
- Bump `version` (semver) in `plugin.json`, add a `CHANGELOG.md` entry.
- Validate with `claude plugin validate .`; try with `claude --plugin-dir <repo>`.
- SKILL.md documents the config keys, the placeholders and the CLI requirement.

## Decisions

- **Skill name `create-structure`, version 0.2.0 -> 0.3.0** — a new skill is a minor bump.

## Open questions

## Acceptance criteria

- [ ] `claude plugin validate .` passes with the new skill.
- [ ] The skill is listed in `plugin.json` and the README sets table with its own section.
- [ ] `version` is bumped and `CHANGELOG.md` has an entry.
- [ ] SKILL.md describes `.planning.json`, the placeholders and the Obsidian CLI requirement.

## Tasks

- T8 — Register and release the skill
