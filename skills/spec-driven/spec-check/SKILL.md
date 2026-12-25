---
name: spec-check
description: Script gate for `docs/<feature>/spec.md`, `acceptance.feature`, `acceptance-tests.txt`, `red-run.txt`, `tasks.json` and the freedom-map `zones` check. It only runs the script and reports PASS or FAIL; the semantic review is `spec-review`. Gate between stages of the pipeline spec-write -> spec-check -> spec-review -> spec-cases -> cases-review -> spec-tasks -> spec-branch -> mark-tasks. Use when the user asks to check/validate a spec, scenarios or tasks file, or when another skill of this pipeline needs a gate check.
---

Pipeline gate. It only checks and reports, never fixes on its own, and passes no semantic judgement. A FAIL blocks moving to the next stage.

## Script

`scripts/check.mjs` in this skill's folder (Node, no dependencies). Run from the project root:

```bash
node <skill folder>/scripts/check.mjs docs/<feature>/spec.md
node <skill folder>/scripts/check.mjs docs/<feature>/acceptance.feature
node <skill folder>/scripts/check.mjs docs/<feature>/acceptance-tests.txt
node <skill folder>/scripts/check.mjs docs/<feature>/red-run.txt
node <skill folder>/scripts/check.mjs docs/<feature>/tasks.json
node <skill folder>/scripts/check.mjs zones docs/<feature> [--base <rev>]
```

File kind is detected from the path. Exit 0 = all PASS, 1 = some FAIL. What is checked:

- **spec.md:** feature folder is kebab-case; limits (≤150 lines / ≤8000 chars, comments excluded); no template comments left; `# ...` title filled in; `## ...` sections match the template in set and order (the section list is embedded in the script and mirrors `spec-write/templates/spec.md`); no empty sections; "Open questions" is empty; no TBD/TODO/FIXME/???; "Type" is `feature` or `tech-debt`; acceptance criteria are numbered `AC1..ACn` in order or not numbered at all.
- **acceptance.feature:** a `Feature:` line; scenarios with a title, a tags line above and steps — every scenario needs at least one `Given`, `When` and `Then`; tags: exactly one `@s<N>` id in file order, at least one entry-point tag (`@api`, `@ui`, ...) and `@ac<N>` coverage tags naming existing spec criteria; every criterion is covered by at least one scenario. The script prints the number of scenarios per entry point. `Background:` before the scenarios is allowed.
- **acceptance-tests.txt:** the list of executable acceptance test files written by `write-acceptance`, one path per line, relative to the project root; no empty list, no duplicates, every path exists; `red-run.txt` exists next to it.
- **red-run.txt:** the red run saved by `write-acceptance`: non-empty, header lines `run at:`, `command:`, `exit code:`, and the exit code is not 0 (a green "red run" tested nothing).
- **tasks.json:** shape `{ "tasks": [...] }`, task fields exactly `id, title, goal, criteria, status, dependsOn` plus the optional `kind: "acceptance"` and `scenarios` (ids `s<N>`); ids `T<N>` unique; status is one of `todo/implement/review/done/blocked`; dependencies exist, no cycles; a started status (`implement` ... `done`) only when all dependencies are `done`. With `acceptance.feature`: exactly one acceptance task, no dependencies, and every other task depends on it directly or through the chain; every scenario a task names exists; every scenario belongs to at least one non-acceptance task. The script also prints a status summary and the list of ready tasks.
- **zones <docs/<feature>>:** freedom-map enforcement: reads `freedom-map.yml` in the project root, takes the changed files (`git status` plus `git diff --base`, default `HEAD`) and prints each with its zone; a red or unlisted path without a matching `path — ...` line in `docs/<feature>/approvals.txt` FAILs. A set `canonical: <path>` must exist — a rotted reference FAILs. Files under `docs/` are skipped. No freedom-map.yml (or no globs in it): every path counts as green, printed as info.
- **stale.txt:** `docs/<feature>/stale.txt` lists, one per line, artifacts still to be re-checked after a return to an earlier stage; while it is not empty every check of the feature FAILs. Remove a line once its artifact is re-checked.

Show the script output to the user as is (briefly); do not retell it in your own words.

## Result

- PASS: "PASS, ready for <next stage>".
- FAIL: the script's reasons and, for each, a proposed fix. Fixes are applied only with the user's consent, then the script runs again.
