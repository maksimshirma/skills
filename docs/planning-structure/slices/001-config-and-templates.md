# 001 Config and templates

## Source

- [Scope](../spec.md#scope)
- [Decisions](../spec.md#decisions)
- [Acceptance criteria](../spec.md#acceptance-criteria)

## Aspect boundary

How the skill finds its settings and a template file, and what happens when they are missing or broken. Placeholder substitution is 005; which notes exist is 002; writing them is 003.

## Summary

Settings come from `.planning.json` in the vault root; a missing file means defaults. For each note kind (year, quarter, week) the skill resolves a template file from the templates directory and hands its text to the substitution step. No template means an empty note and a warning.

## Details/contract

```json
{
  "planningDir": "Planning",
  "templatesDir": "_resources/templates",
  "templates": { "year": "year-plan", "quarter": "quarter-plan", "week": "week-plan" }
}
```

- `planningDir` and `templatesDir` are relative to the vault root; template file = `<templatesDir>/<name>.md`.
- Any key may be omitted: the default above applies to it.

## Decisions

- **The config also has `planningDir` (default `Planning`), the root folder of the year folders** — other users of the skills may keep planning elsewhere; a fixed `Planning` rejected.
- **A malformed `.planning.json` stops the run with an error; nothing is created and defaults are not substituted silently** — hidden fallback to defaults rejected.
- **One warning text for a missing template file or a missing `templatesDir`: `No template <templatesDir>/<name>.md: <path> created empty, add a template`** — one message is enough.

## Open questions

## Acceptance criteria

- [ ] Without `.planning.json` the defaults above are used.
- [ ] With `.planning.json`, `planningDir`, `templatesDir` and template names are taken from it, per key.
- [ ] A malformed `.planning.json` creates nothing and shows an error.
- [ ] A missing template gives an empty note and a warning naming the expected template path.

## Tasks

- T1 — Planner script: config loading
- T2 — Planner script: template lookup
