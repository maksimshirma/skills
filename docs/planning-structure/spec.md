# Planning structure

## Type

feature

## Purpose

Planning for a week, a quarter and a year is built by hand every time: folders, notes and links between them are recreated from templates manually. The agent should create this structure itself from the user's templates. Content of the created notes stays with the user.

## Scope

**In scope:**
- Create the structure of a new year, or extend an existing one.
- Notes are created from templates (year-plan, quarter-plan, week-plan) taken from a templates directory; default for the author is `_resources/templates`.
- The user of the skills can override the templates directory.
- The user of the skills can override template names (year-plan, quarter-plan, week-plan).
- The agent works with the vault through native Obsidian tools; if they need a custom plugin, it is developed within this feature.

**Out of scope:**
- Filling created notes with data (goals, milestones, weekly tasks): not the agent's job in these skills.

## How it works

1. User -> asks to create a year -> agent creates the year structure from the templates -> user gets empty notes to fill in.
2. User -> asks to extend an existing year -> agent adds the missing parts -> user gets the new notes next to the existing ones.

## Decisions

- **Layout is the real `Planning/<YYYY>/` one: `plan.md`, `qN/qN.md`, `qN/wK.md`, not configurable inside `planningDir`** — it is how the author works today; the `year-plan-<YYYY>.md` layout from Projects/CLAUDE.md is rejected, CLAUDE.md is to be fixed separately.
- **Missing template (year, quarter or week): create an empty note and warn that a template should be added** — the agent invents no template content; stopping on year/quarter rejected, one rule for all three.
- **Obsidian CLI is the primary tool; a custom plugin only if the CLI is not enough** — official native tool, plugin is built on a concrete gap.
- **One skill in a new set `planning`** — new topic, does not mix with spec-driven; year, quarter and week are modes of that skill.
- **Extend only adds missing notes; existing files are never touched or overwritten, skipped ones are listed in the report** — protects the user's filled content; asking on conflict rejected.
- **A quarter gets its real number of weeks (not a fixed 13)** — matches the calendar.
- **The agent substitutes the year and structure links into templates (tags with the year, `quarters` in the year note)** — copying as is rejected.
- **Overrides (templates dir, template names) live in a config file in the vault** — stored next to the data, no need to repeat per run.
- **A week starts on Monday and belongs to the quarter containing its Monday; w1 is the first week whose Monday is ≥ the 1st day of the quarter** — a boundary week stays in one quarter only.
- **Placeholders replaced by the skill: `{{year}}`, `{{quarter}}`, `{{week}}`, `{{quarters}}` (wiki-links to quarters); everything else stays as is** — documented in SKILL.md, the user adds them to their own templates.
- **Config is `.planning.json` in the vault root: `planningDir` (default `Planning`), `templatesDir` (relative to the vault root, default `_resources/templates`) and `templates` {year, quarter, week} (defaults year-plan, quarter-plan, week-plan); no file means defaults** — simple and stored with the data.
- **Obsidian CLI unavailable: the agent stops and tells how to enable it, no fallback to direct file writes** — keeps the work on native tools.

## Open questions

## Acceptance criteria

- [ ] A "create year YYYY" request creates `Planning/YYYY/plan.md`, `qN/qN.md` and `qN/wK.md` for all weeks by the Monday rule.
- [ ] A repeated run on a year with some files adds only the missing ones; existing content is unchanged, skipped files are listed in the report.
- [ ] Templates are taken from `templatesDir` of `.planning.json` (default `_resources/templates`) by the names from the config; without the file, defaults are used.
- [ ] `{{year}}`, `{{quarter}}`, `{{week}}`, `{{quarters}}` are replaced in created notes.
- [ ] No template: an empty note is created and a warning is shown.
- [ ] The agent fills no note content except placeholders.
- [ ] The skill in `skills/planning/` is registered in `plugin.json` and README, the version is bumped, `CHANGELOG.md` has an entry.

## Slices

- [001-config-and-templates](slices/001-config-and-templates.md) — `.planning.json`, template lookup, missing template.
- [002-structure-generation](slices/002-structure-generation.md) — layout under `planningDir`, week rule, extend (missing only), report.
- [003-obsidian-integration](slices/003-obsidian-integration.md) — notes created through the Obsidian CLI, availability check, vault targeting.
- [004-skill-packaging](slices/004-skill-packaging.md) — skill `create-structure` in set `planning`, plugin registration, release.
- [005-placeholders](slices/005-placeholders.md) — the four placeholders, their values and availability per note kind.
