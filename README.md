# maksimshirma-skills

Claude Code plugin with personal agent skills, grouped into sets by topic. Each set lives in `skills/<set>/`.

| Set | Topic |
|---|---|
| [spec-driven](#spec-driven) | Deliberate feature work: spec -> slices -> tasks -> execution, every decision made by the user |

## Install

```bash
claude plugin marketplace add /Users/maksim/Projects/Code/active/skills
claude plugin install maksimshirma-skills@maksimshirma
```

Skills are namespaced: `maksimshirma-skills:<skill>`.

Refresh the installed copy after changes in this repo (versions are not bumped until the first push):

```bash
claude plugin marketplace update maksimshirma
claude plugin uninstall maksimshirma-skills@maksimshirma
claude plugin install maksimshirma-skills@maksimshirma
```

## spec-driven

The agent proposes and asks; every decision is made by the user.

```
spec-write -> spec-check -> spec-slice -> spec-check (each slice) -> spec-tasks -> mark-tasks
```

| Skill | What it does |
|---|---|
| `spec-write` | Writes `docs/<feature>/spec.md` from the template, closes questions via grilling |
| `spec-check` | Gate: `scripts/check.mjs` (limits, sections, open questions, tasks.json schema) + semantic review |
| `spec-slice` | Splits the spec into slices `slices/NNN-<aspect>.md` |
| `spec-tasks` | Cuts a slice into tasks in `tasks.json` |
| `mark-tasks` | Executes tasks: slice gate, implementation, review with the user, statuses |

Moving to the next stage is forbidden while `spec-check` FAILs or "Open questions" are not empty.

Layout in a project:

```
docs/<feature>/             # kebab-case
  spec.md                   # ≤150 lines, ≤8000 chars
  slices/001-<aspect>.md    # ≤60 lines, ≤3000 chars
  tasks.json
```

Templates: `skills/spec-driven/spec-write/templates/spec.md`, `skills/spec-driven/spec-slice/templates/slice.md`.

Dependency — the `grilling` skill from Matt Pocock's set:

```bash
claude plugin install mattpocock-skills@claude-plugins-official
```

Running the check script:

```bash
node skills/spec-driven/spec-check/scripts/check.mjs docs/<feature>/spec.md docs/<feature>/slices/*.md docs/<feature>/tasks.json
```
