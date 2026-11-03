---
name: spec-check
description: Check `docs/<feature>/spec.md`, a slice `slices/NNN-*.md`, or `tasks.json` against the template and limits. Gate between stages of the pipeline spec-write -> spec-slice -> spec-tasks -> mark-tasks. Use when the user asks to check/validate a spec, slice or tasks file, or when another skill of this pipeline needs a gate check.
---

Pipeline gate. It only checks and reports, never fixes on its own. A FAIL blocks moving to the next stage.

## Mechanical check

Script `scripts/check.mjs` in this skill's folder (Node, no dependencies). Run from the project root:

```bash
node <skill folder>/scripts/check.mjs docs/<feature>/spec.md
node <skill folder>/scripts/check.mjs docs/<feature>/slices/*.md
node <skill folder>/scripts/check.mjs docs/<feature>/tasks.json
```

File kind is detected from the path. Exit 0 = all PASS, 1 = some FAIL. What is checked:

- **spec.md and slices:** feature folder is kebab-case; slice name is `NNN-kebab-case.md` with a unique number; limits (spec ≤150 lines / ≤8000 chars, slice ≤60 / ≤3000, comments excluded); no template comments left; `# ...` title filled in; `## ...` sections match the template in set and order (templates: `spec-write/templates/spec.md`, `spec-slice/templates/slice.md`); no empty sections (except "Slices" and "Tasks", filled later); "Open questions" is empty; no TBD/TODO/FIXME/???; spec "Type" is `feature` or `tech-debt`; slice "Source" links to `../spec.md`.
- **tasks.json:** shape `{ "tasks": [...] }`, task fields exactly `id, title, slice, goal, criteria, status, dependsOn`; ids `T<N>` unique; slice file exists; `criteria` is a non-empty array; status is one of `todo/in_progress/review/done/blocked`; dependencies exist, no cycles; `in_progress/review/done` only when all dependencies are `done`. The script also prints a status summary and the list of ready tasks.

Show the script output to the user as is (briefly); do not retell it in your own words.

## Semantic check (done by the agent)

Only after the mechanical check passes:

- **spec.md:** "Purpose" explains the problem and outcome, not the solution; "Scope" has an explicit "Out of scope"; acceptance criteria are verifiable (no "convenient", "fast" without numbers); the text has no decision-like statements that are missing from "Decisions" and were not confirmed by the user.
- **slice:** "Source" links point to existing spec sections; the slice introduces no requirements absent from the spec; it does not contradict the spec's "Decisions"; its boundary does not overlap other slices without an explicit split; criteria are verifiable.
- **tasks.json:** each task's `criteria` derive from its slice's criteria; no tasks outside the slice's scope.

Each finding: `<file>:<section> — <problem> — <proposed fix>`.

## Result

- PASS: "PASS, ready for <next stage>".
- FAIL: list of reasons (mechanical + semantic) and proposed fixes. Fixes are applied only with the user's consent, then the check runs again.
- Found a fork the user must decide: add it to "Open questions" (with consent) — that is an automatic FAIL until it is closed via grilling.
