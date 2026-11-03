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

## Releasing
- Until the first commit and push, `version` stays `0.1.0` and changes go into the `0.1.0` CHANGELOG entry. After that: bump `version` in `.claude-plugin/plugin.json` and add a CHANGELOG entry for every user-visible change.
- Validate with `claude plugin validate .`.
- Refresh the installed copy: `claude plugin marketplace update maksimshirma`, then reinstall (no bump) or `claude plugin update maksimshirma-skills@maksimshirma` (after a bump).
