# 003 Retro process

## Source

- [How it works](../spec.md#how-it-works)
- [Decisions](../spec.md#decisions)

## Aspect boundary

The skill `retro`: processing of the collected data. Filling the log is the capture skill, slice 010; the log is slice 002, its command line slice 009.

## Summary

The user starts `retro`, which reads the unprocessed misses, finds recurring root causes, checks earlier fixes, proposes fixes and applies the approved ones. It knows nothing about the pipeline and reads only the log, so it works on any project.

## Details/contract

- Retro flow: `begin` (expired data deleted, foreign `pending` warned about) -> read -> group by root cause -> recurrence check of earlier fixes -> proposals -> user's ok -> apply -> `run` -> markdown report in chat.
- Report sections: summary (retro id, entries read); recurring causes (cluster, count, stages, who caught, distance `stage` -> `caughtStage`); check of earlier fixes (held or recurred); proposed fixes (target, priority level, diff); declined and deferred; applied after the ok.
- No new misses: say so, show the deferred clusters of the last `retro-run`, stop; `begin` creates no `pending`, no `retro-run` is written.
- Fix target priority: a mechanical check (script, hook, linter, test), then a skill or template edit, then prose in an instruction file. A new rule comes with a proposal to remove or merge outdated ones.
- Targets are detected by known names (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `.cursor/rules`, `.github/copilot-instructions.md`, skill folders); the agent asks when nothing is found or the target is ambiguous.
- Cluster: the agent names a root cause in kebab-case; `match` is `kind` plus tags; a miss belongs to the cluster when its `kind` equals and it has all `match` tags. Recurrences are counted by `retro-log read` (slice 009).
- The report is not stored; the project receives only approved fixes.

## Decisions

- **`retro` runs on the user's request; the last pipeline stage suggests it after the full review** — rejected: a threshold of entries.

## Open questions

## Acceptance criteria

- [ ] `retro` changes no file without the user's ok.
- [ ] The report shows causes, fixes by priority and the recurrence check.
- [ ] A `retro-run` is recorded after applying fixes.
- [ ] `retro` works on a project without this plugin's skills.

## Tasks

- T7 — Skill retro
- T9 — Release set retro
