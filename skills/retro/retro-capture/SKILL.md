---
name: retro-capture
description: Record one miss of the agent in the project's miss log. Call it right away when the user corrects the agent, a review sends work back, a gate or check fails, a task is blocked or its status moves back, a gap in the spec or requirements is found later, or you notice you broke a rule or an instruction. Works on any project and stack.
---

Writes one record per miss so a later `retro` can find recurring causes. It writes at once, never asks the user first, and never edits the log file: only the script writes it.

## Script

`scripts/retro-log.mjs` in this skill's folder (Node, no dependencies). The project is taken from the current git repository.

```bash
node <skill folder>/scripts/retro-log.mjs tags
node <skill folder>/scripts/retro-log.mjs add --stage S --source X --kind K --tags a,b --summary "..." --expected "..." --caught-by W [--caught-stage S] [--ref R]
```

## Call

1. Run `tags` and read the project's known tags.
2. Run `add` once for the miss. The reply lists the tags that are new for the project; if one duplicates a known tag in meaning, use the known one next time.
3. Show one line to the user, `logged miss: <summary>`, and go on with the work.

Exit 2 means invalid input: read the message, fix the flags, call again.

## Fields

- `--summary`: what you did wrong; `--expected`: what was expected. Up to 300 characters each, concrete.
- `--kind`: `missing-context`, `misread-requirement`, `process-violation`, `instruction-ambiguity`, `tool-failure`, `quality-defect` or `other`. Pick by root cause: you lacked a fact about the project or business, understood the requirement wrongly, skipped a step, followed an unclear instruction, a tool failed, the result was just poor.
- `--caught-by`: `user`, `review`, `test`, `gate`, `self` or `tool`.
- `--stage`: what you were doing when the miss was made; `--caught-stage` only when it was caught during something else. Use the stage names you find in the skills in use (not necessarily this plugin's) or in the project's instruction files. Without such a convention: `spec`, `tests`, `implementation`, `docs`.
- `--source`: the name of the active skill, else `manual`.
- `--ref`: an optional pointer, a file, a task or a commit.

## Tags

1 to 5 tags per miss, each `[action]-noun-properties`: lower-case words joined by `-`, at most 4 words. Action is a base-form verb and only when the miss is an action (`use`, `skip`, `ignore`, `assume`, `invent`); noun is singular (`router`, `test`, `config`, `field`); properties follow (`custom`, `failing`, `outdated`).

| Miss | Tag |
|---|---|
| Took the stock router, not the project's own | `use-router-standard` |
| Skipped a failing test | `skip-test-failing` |
| Invented an API field | `invent-field-api` |
| Did not know the project has its own router (no action) | `router-custom` |

Reuse a tag from `tags` when it fits; a new tag only when none does.

## Rules

- One record per miss; do not log the same miss twice.
- A return between stages (a defect found later that came from an earlier stage) is one miss: `--stage` is where it was made, `--caught-stage` where it was found.
- Never write or edit the log file; never log secrets or personal data in `summary` or `expected`.
