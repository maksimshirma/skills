---
name: spec-review
description: Semantic review of `docs/<feature>/spec.md` by a separate agent with a clean context, after the script gate `spec-check` passes. Second step of the pipeline spec-write -> spec-check -> spec-review -> spec-cases. Use when the user asks to review a spec, or when spec-write has produced a spec that passed spec-check.
---

Reads the spec the way a stranger would and finds what the script cannot: unclear purpose, missing boundaries, unverifiable criteria, unconfirmed decisions. It only reviews: it never edits the spec.

## Isolation

The author of an artifact checks it badly, so the review runs in a separate agent with a clean context and gets only the inputs below, never the history of the work.

- Run the review in a subagent, a task or a new session, whichever the agent has. Pass exactly the inputs and the checks of this skill.
- No way to start a clean context: ask the user to open a new session and run `spec-review` there.
- The user refuses: review in place and write `isolation: no` as the last line of the result, so the report says "review without isolation".

## Inputs

- `docs/<feature>/spec.md`;
- its template, `spec-write/templates/spec.md`;
- the project's instruction files (`CLAUDE.md`, `AGENTS.md`, ...).

Entry: `spec-check` on the spec is PASS. FAIL: stop and send the author back to `spec-write`.

## What to check

- "Purpose" explains the problem and the outcome, not the solution.
- One vertical behaviour: "How it works" flows from a user-facing entry point to an observable result through the layers; it is not a single layer, not an aspect, and contains no second behaviour (that is a separate feature).
- "Scope" has an explicit "Out of scope"; nothing in "How it works" or "Acceptance criteria" lies outside "In scope".
- "How it works" describes behaviour, not code, transport or storage.
- Every acceptance criterion is verifiable: actor + observable result, no "convenient" or "fast" without numbers.
- Data the acceptance criteria will assert on (example entities, visible names/sections, payload shapes) is decided in the spec or explicitly left free; no criterion references undefined "the data".
- Decision-like statements elsewhere in the text are missing from "Decisions"; each decision says why and what was rejected.
- Sections do not contradict each other or the project's instruction files.
- Nothing is invented: statements that look like unconfirmed assumptions.

## Result

PASS or FAIL on the first line, then one line per finding:

```
<artifact>:<place> — <problem>. <what to do>.
```

The last line is `isolation: yes` or `isolation: no`. FAIL when at least one finding blocks the move to `spec-cases`. Show the result to the user as is; fixes go back through `spec-write`.
