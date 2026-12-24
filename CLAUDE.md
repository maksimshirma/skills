# maksimshirma-skills

Claude Code plugin (`maksimshirma-skills`, marketplace `maksimshirma`) with personal agent skills.

## Language
- Everything in this repo is written in English: SKILL.md files, templates, template comments, scripts (code, comments, output messages), README, CHANGELOG, commit messages.
- Conversations with the user may be in another language; files committed here are always English.

## Structure
- Skills are grouped into sets by topic: `skills/<set>/<skill-name>/` (both kebab-case). A new topic gets a new set; never mix unrelated skills in one set.
- Each skill has `SKILL.md`; bundled assets go next to it (`templates/`, `scripts/`). Cross-skill references stay inside the set.
- Every skill must be listed in `.claude-plugin/plugin.json` `skills`; every set is listed in the README sets table with its own section.
- Scripts are Node, no dependencies.

## Gates are code
- Every gate in the pipeline (structure checks, freedom-map zone enforcement, review report shape, red-run evidence) must be an executable check: a script with a non-zero exit on failure, invoked by the skill, its output passed to the next stage. A check described in a SKILL.md with no script behind it is a defect — add the script or drop the check.
- SKILL.md prose carries only what no machine can check: priorities, the "why" of decisions, intent-level negative rules.
- Machine artifacts over retold results: where a stage produces evidence (a diff sorted by zones, a red test run, a review round), the skill saves the raw output under `docs/<feature>/` and the next stage reads the artifact, not the agent's summary of it.
- `check.mjs` stays mechanical: parsing, matching, counting, exit codes. Semantic judgement lives in the review agents. New checks follow the same split.

## Releasing
- Published as `maksimshirma/skills` on GitHub (private). Installed copies update only from pushed commits with a bumped version.
- Every user-visible change: bump `version` in `.claude-plugin/plugin.json` (semver) and add a `CHANGELOG.md` entry; without a bump `plugin update` does not pick it up.
- Validate with `claude plugin validate .`; try local changes with `claude --plugin-dir <repo path>` before pushing.
- Refresh an installed copy: `claude plugin marketplace update maksimshirma` + `claude plugin update maksimshirma-skills@maksimshirma`.
