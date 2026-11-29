# 003 Skill packaging

## Source

- [Scope](../spec.md#scope)
- [Acceptance criteria](../spec.md#acceptance-criteria)

## Aspect boundary

Where the skill lives in the repo and how it is released. Behaviour is 001 and 002.

## Summary

One skill in the existing set `planning`, written in English like the rest of the repo. It is registered in the plugin and the README and released with a version bump and a changelog entry.

## Details/contract

- Path: `skills/planning/find-week/SKILL.md`, the script in `scripts/` next to it (Node, no dependencies).
- Add the skill to `skills` in `.claude-plugin/plugin.json`.
- README: extend the `planning` section.
- Bump `version` in `plugin.json`, add a `CHANGELOG.md` entry.
- Validate with `claude plugin validate .`; try with `claude --plugin-dir <repo>`.

## Decisions

- **Skill name `find-week`, version 0.3.2 -> 0.4.0** — a new skill is a minor bump, as for `create-structure`.

## Open questions

## Acceptance criteria

- [ ] `claude plugin validate .` passes with the new skill.
- [ ] The skill is listed in `plugin.json` and in the README `planning` section.
- [ ] `version` is bumped and `CHANGELOG.md` has an entry.

## Tasks

- T5 — Finish SKILL.md
- T6 — Register and release
