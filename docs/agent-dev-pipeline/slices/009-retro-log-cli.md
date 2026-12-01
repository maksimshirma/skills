# 009 Retro log CLI

## Source

- [How it works](../spec.md#how-it-works)
- [Decisions](../spec.md#decisions)

## Aspect boundary

The command line of `retro-log.mjs`: commands, flags, output, exit codes and the tag naming rule. Storage and records are slice 002, the retrospective flow is slice 003.

## Summary

Agents call the script with plain flags, with no JSON to quote on `add`. Commands that feed the retrospective print JSON. The script counts recurrences itself, so the model never counts log lines by eye.

## Details/contract

- Exit codes: 0 ok, 2 invalid input, 3 foreign `pending`.
- `add --stage --source --kind --tags a,b --summary --expected --caught-by [--caught-stage --ref]`; the reply lists the tags that are new for the project.
- `begin [--inherit]`: prints JSON `{retroId, expiredDeleted, foreignPending[]}`; code 3 on a foreign `pending`, repeat with `--inherit` after the user's ok.
- `run`: `retro-run` JSON on stdin.
- `prune`: deletes sealed files whose `retro-run` is older than 180 days; `begin` calls it first.
- `read`: prints JSON of `pending` misses and earlier `retro-run` records; each earlier fix carries `recurrences`, the number of misses after `fixedAt` whose `kind` equals the cluster's and whose tags include all `match` tags.
- `tags`: prints the project's tags with counts.
- Tag rule: `[action]-noun-properties`, lower-case words joined by `-`; action is a base-form verb and only when the miss is an action, noun is singular, properties follow (`use-router-standard`, `skip-test-failing`, `router-custom`). The script checks only the shape: up to 4 words, up to 5 tags per miss.

## Decisions

- **`add` takes flags, `run` takes JSON on stdin** — no escaping for the agent.
- **The tag rule narrows the number of tags; skills explain the word order, the script checks the shape** — rejected: free tags.
- **The script counts recurrences; `tags` lists known tags so agents reuse them** — rejected: the model counting by eye.

## Open questions

## Acceptance criteria

- [ ] `add` rejects a tag that breaks the shape and more than 5 tags.
- [ ] The reply of `add` lists the new tags.
- [ ] `begin` exits with 3 on a foreign `pending` and succeeds with `--inherit`.
- [ ] `read` prints `recurrences` for every earlier fix.
- [ ] `tags` prints the project's tags with counts.

## Tasks

- T5 — retro-log add and tags
- T6 — retro-log begin, run, prune, read
