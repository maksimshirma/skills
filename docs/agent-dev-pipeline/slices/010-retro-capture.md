# 010 Retro capture

## Source

- [How it works](../spec.md#how-it-works)
- [Decisions](../spec.md#decisions)

## Aspect boundary

The skill `retro-capture` of the `retro` set: its description, triggers and calls of the log script. Processing is slice 003, the command line slice 009, the log slice 002.

## Summary

A skill whose description makes the agent call it when the agent misses. Pipeline skills never mention it, so it works on any stack. Each call writes one miss through `retro-log add`; the agent never touches the log file.

## Details/contract

- Triggers, named in the description: the user corrects the agent; a review returns work; a gate fails; a task is blocked or its status moves back; a spec gap is found later; the agent notices it broke a rule or an instruction.
- A call: `retro-log tags` first, then `retro-log add` with flags (slice 009).
- The skill explains the tag rule of slice 009 and how to pick `kind` and `caughtBy`.
- One record per miss; the skill writes at once and shows one line `logged miss: <summary>`, no confirmation.
- `stage` and `caughtStage` follow the stage naming the agent finds in the skills in use (not necessarily this plugin's) or in the project's instruction files; without a convention the default set is `spec`, `tests`, `implementation`, `docs`. `source` is the active skill's name, else `manual`.

## Decisions

- **The description makes the agent call the skill; pipeline skills do not mention it** — rejected: a Trace section in every pipeline skill.
- **Only the wording of the description raises the reliability of the trigger** — rejected: a line in the project's instruction file added by `retro`.
- **The skill logs without asking** — rejected: asking on every miss interrupts the work.

## Open questions

## Acceptance criteria

- [ ] The description lists the triggers.
- [ ] The skill calls `retro-log tags`, then `retro-log add`, and never writes the log file.
- [ ] It works on a project without the other skills of this plugin.
- [ ] One call writes one miss.

## Tasks

- T8 — Skill retro-capture
