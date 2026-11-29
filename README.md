# maksimshirma-skills

Claude Code plugin with personal agent skills, grouped into sets by topic. Each set lives in `skills/<set>/`.

| Set | Topic |
|---|---|
| [spec-driven](#spec-driven) | Deliberate feature work: spec -> slices -> tasks -> execution, every decision made by the user |

## Install

```bash
claude plugin marketplace add maksimshirma/skills
claude plugin install maksimshirma-skills@maksimshirma
```

The repo is private: installing requires read access to it via your git credentials.

Skills are namespaced: `maksimshirma-skills:<skill>`.

Update to the latest released version:

```bash
claude plugin marketplace update maksimshirma
claude plugin update maksimshirma-skills@maksimshirma
```

## Development

Try local changes without installing:

```bash
claude --plugin-dir /path/to/skills
```

Every user-visible change bumps `version` in `.claude-plugin/plugin.json` and gets a `CHANGELOG.md` entry; without a bump `plugin update` does not pick it up. Validate with `claude plugin validate .`.

## spec-driven

The agent proposes and asks; every decision is made by the user.

```
spec-write -> spec-check -> spec-slice -> spec-check (each slice) -> spec-tasks -> spec-branch -> mark-tasks
```

| Skill | What it does |
|---|---|
| `spec-write` | Writes `docs/<feature>/spec.md` from the template, closes questions via grilling |
| `spec-check` | Gate: `scripts/check.mjs` (limits, sections, open questions, tasks.json schema) + semantic review |
| `spec-slice` | Splits the spec into slices `slices/NNN-<aspect>.md` |
| `spec-tasks` | Cuts a slice into tasks in `tasks.json` |
| `spec-branch` | Creates branch `feat/<feature>` from the default branch and a worktree, moves `docs/<feature>/` there, commits it as the first commit |
| `mark-tasks` | Executes tasks: slice gate, implementation, review with the user, statuses |

Grilling and "ok" gates use tabbed questions (`AskUserQuestion`) when the agent has the tool, text otherwise; a tab question carries its material inside the question or `preview`.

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
