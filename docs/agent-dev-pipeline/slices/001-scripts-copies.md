# 001 Scripts copies

## Source

- [Decisions](../spec.md#decisions)
- [Acceptance criteria](../spec.md#acceptance-criteria)

## Aspect boundary

Where scripts live, how skills get them and the tests that guard the copies. The behaviour of `retro-log.mjs` is slice 002; the gate checks of `check.mjs` are slices 004 and 005.

## Summary

Every script has one source in the root `scripts/`. Skills must work when installed alone (other agents often install a single skill folder), so each skill that runs a script holds an identical copy in its own `scripts/`. A test keeps the copies equal to the source.

## Details/contract

| Script | Source | Copied into |
|---|---|---|
| `check.mjs` | `scripts/check.mjs` | every skill that runs a gate |
| `retro-log.mjs` | `scripts/retro-log.mjs` | the two skills of the `retro` set |

- Scripts are Node, no dependencies; they do one concrete job and know nothing about the agent environment.
- `scripts/copies.json` maps each script to the skills that hold a copy; `scripts/sync.mjs` copies sources into them.
- `scripts/scripts.test.mjs` (`node --test`): every copy is byte-identical to its source; every skill that calls a script is in the manifest; scripts hold no agent-specific path or variable.
- `check.mjs` moves to the root `scripts/`; `spec-check` keeps a copy.

## Decisions

- **One source in the root `scripts/`, an identical copy in every skill that needs it** — rejected: relaxing the "inside the set" rule, a gate set, an npm package.
- **The exact list of copies is kept by the manifest, not by the slice** — the skill names are not fixed yet.
- **The binding test scans scripts only, not `SKILL.md` texts**
- **Scripts never know about the agent environment** — a script does one job; no `~/.claude` paths, no agent variables.

## Open questions

## Acceptance criteria

- [ ] Root `scripts/` holds `check.mjs` and `retro-log.mjs`.
- [ ] The equality test fails when any copy differs from its source.
- [ ] The test fails when a script mentions an agent-specific path or variable.
- [ ] A skill folder copied alone runs its scripts.

## Tasks

- T1 — Root scripts and sync
- T2 — Tests for script copies
