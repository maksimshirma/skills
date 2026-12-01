---
name: spec-check
description: Script gate for `docs/<feature>/spec.md`, a slice `slices/NNN-*.md`, `tasks.json` and `cases/NNN-*.md`. It only runs the script and reports PASS or FAIL; the semantic review is `spec-review`. Gate between stages of the pipeline spec-write -> spec-review -> spec-slice -> spec-tasks -> mark-tasks. Use when the user asks to check/validate a spec, slice or tasks file, or when another skill of this pipeline needs a gate check.
---

Pipeline gate. It only checks and reports, never fixes on its own, and passes no semantic judgement. A FAIL blocks moving to the next stage.

## Script

`scripts/check.mjs` in this skill's folder (Node, no dependencies). Run from the project root:

```bash
node <skill folder>/scripts/check.mjs docs/<feature>/spec.md
node <skill folder>/scripts/check.mjs docs/<feature>/slices/*.md
node <skill folder>/scripts/check.mjs docs/<feature>/cases/*.md
node <skill folder>/scripts/check.mjs docs/<feature>/tasks.json
```

File kind is detected from the path. Exit 0 = all PASS, 1 = some FAIL. What is checked:

- **spec.md and slices:** feature folder is kebab-case; slice name is `NNN-kebab-case.md` with a unique number; limits (spec ≤150 lines / ≤8000 chars, slice ≤60 / ≤3000, comments excluded); no template comments left; `# ...` title filled in; `## ...` sections match the template in set and order (the section lists are embedded in the script and mirror `spec-write/templates/spec.md` and `spec-slice/templates/slice.md`); no empty sections (except "Slices" and "Tasks", filled later); "Open questions" is empty; no TBD/TODO/FIXME/???; spec "Type" is `feature` or `tech-debt`; slice "Source" links to `../spec.md`; acceptance criteria of a slice are numbered `AC1..ACn` in order or not numbered at all.
- **cases/NNN-*.md:** named like its slice; blocks `### TC-NNN-<k> <title>` with keys `covers`, `level`, `given`, `steps`, `expected` in this order, all required; `level` is `unit`, `integration` or `e2e`; steps numbered from 1; ids unique and carrying the file number; `covers` names existing criteria `AC<n>` of the slice; every criterion has at least one case. No line or char limit. The script prints the number of cases per level.
- **tasks.json:** shape `{ "tasks": [...] }`, task fields exactly `id, title, slice, goal, criteria, status, dependsOn` plus the optional `cases`; ids `T<N>` unique; optional field `cases` (case ids `TC-NNN-<k>`); slice file exists; a slice with numbered criteria needs its cases file, every case belongs to at least one task, every case a task names exists (features without numbered criteria are not touched); `criteria` is a non-empty array; status is one of `todo/tests/test_review/code/code_review/done/blocked`; dependencies exist, no cycles; a started status (`tests` ... `done`) only when all dependencies are `done`. The script also prints a status summary and the list of ready tasks.

- **stale.txt:** `docs/<feature>/stale.txt` lists, one per line, artifacts still to be re-checked after a return to an earlier stage; while it is not empty every check of the feature FAILs. Remove a line once its artifact is re-checked.

Show the script output to the user as is (briefly); do not retell it in your own words.

## Result

- PASS: "PASS, ready for <next stage>".
- FAIL: the script's reasons and, for each, a proposed fix. Fixes are applied only with the user's consent, then the script runs again.
