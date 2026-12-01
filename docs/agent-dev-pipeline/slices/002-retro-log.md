# 002 Retro log

## Source

- [How it works](../spec.md#how-it-works)
- [Decisions](../spec.md#decisions)

## Aspect boundary

The log script `retro-log.mjs`: path, files, record schema, lifecycle, cleanup. Its command line is slice 009, the retrospective flow slice 003.

## Summary

One append-only log per project, outside the repo; only the script writes it. Misses go to `open.jsonl`. A retrospective seals its cycle into one file with its `retro-run`; expired cycles are deleted whole, so no file is rewritten.

## Details/contract

- Base: `$AGENT_RETRO_HOME`, else `$XDG_STATE_HOME/agent-retro`, else `~/.local/state/agent-retro` (Windows `%LOCALAPPDATA%\agent-retro`); project `projects/<slug>-<hash>/`: slug is the last path segment, hash comes from the remote URL normalized to `host/path` (no scheme, login or `.git`, lower-case host, so ssh and https give one key), else from the git common dir.
- Files: `open.jsonl`, `pending/<retro-id>.jsonl`, `sealed/<retro-id>.jsonl`; append only. Limits: `miss` ≤4 KB, `retro-run` ≤64 KB.
- `miss`: `type`, `v`, `id` (ULID, own code), `ts`, `stage`, `source`, `kind` (`missing-context` / `misread-requirement` / `process-violation` / `instruction-ambiguity` / `tool-failure` / `quality-defect` / `other`), `tags`, `summary`, `expected` (≤300 chars), `caughtBy` (`user` / `review` / `test` / `gate` / `self` / `tool`), optional `caughtStage`, `ref`.
- `retro-run`: `type`, `v`, `id`, `ts`, `entriesRead`, `clusters[{name, match{kind,tags}, count}]`, `fixes[{cluster, target, summary, fixedAt}]`, `declined[{cluster, reason}]`, `deferred[{cluster}]`.
- Lifecycle: `begin` deletes sealed files whose `retro-run` is older than 180 days, then renames `open.jsonl` to `pending/<id>.jsonl`; `run` appends `retro-run`, merges inherited files and seals the file.
- Commands and their interface: slice 009.

## Decisions

- **Everything in `pending` counts as processed, deferred and declined included.**
- **A foreign `pending` is never taken silently; after the user's confirmation it is inherited as `pending/<new-id>.inherited-<old-id>.jsonl`, and the old retrospective's `run` fails with an explanation** — rejected: a 24 h timeout.

## Open questions

## Acceptance criteria

- [ ] `add` appends a valid `miss` to `open.jsonl` and rejects a line over the limit.
- [ ] Existing log files are never truncated or rewritten.
- [ ] `begin` deletes expired sealed files before anything else.
- [ ] `begin` reports a foreign `pending` and does not take it silently.
- [ ] After inheritance the old retrospective's `run` fails with an explanation.
- [ ] Worktrees of one repo get the same project key.

## Tasks

- T3 — retro-log storage core
- T4 — retro-log lifecycle
