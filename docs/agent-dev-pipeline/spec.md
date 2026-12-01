# Agent dev pipeline

## Type

feature

## Purpose

Development with an agent has no defined pipeline: stage borders and the criteria to move forward, go back or continue are unclear, and the agent's recurring mistakes (misreading the project, the business or the process) are not captured and fixed. This feature defines the pipeline Specification -> Implementation -> Confirmation as skills of this plugin, with a Retrospective standing apart from the stages that finds recurring mistakes and fixes their causes.

## Scope

**In scope:**
- Specification (set `spec-driven`): spec, spec review, test cases, test case review; `spec-write` exists, `spec-review`, test cases and their review are added.
- Implementation as a new set: tests, test review, code, code review.
- Confirmation as a new set: documentation, documentation review, full review.
- Retrospective as a separate set: capture of misses, aggregation, processing, report.
- Borders of every stage: entry, exit, return, continue.
- Fate of the border skills `spec-tasks`, `spec-branch`, `mark-tasks`.
- Skills work with any agent and on any project, not only on this plugin's stack.

**Out of scope:**
- Automatic application of fixes: no change to `AGENTS.md`, `CLAUDE.md` or skills without the user's ok.
- Aggregation across projects: the log and the retrospective live inside one project.
- Hooks of specific agents: capture is done by skills; hooks can be added later.
- UI or dashboard of the log: the report is markdown text in chat.

## How it works

1. A feature goes through: spec -> spec review -> test cases -> test case review -> tests -> tests review -> code -> code review -> documentation -> documentation review -> full review.
2. When the agent misses (the user corrects it, a review returns work, a gate fails, a task is blocked, a gap in the spec is found later), the capture skill of the `retro` set, which its description makes the agent call, appends a record through the log script. Pipeline skills never mention it. The agent never edits the log.
3. The user starts `retro` (suggested after the full review). It deletes expired data, reads the unprocessed misses, groups them by root cause, checks whether earlier fixes held, proposes fixes, applies the approved ones and shows a markdown report in chat.
4. A defect found at stage N that comes from an earlier stage stops the work: it is logged, the user confirms the return, the earlier artifact is fixed and its gate passes again, dependent artifacts are marked stale and redone.

## Decisions

- **Confirmation is in scope as a whole** — rejected: deferring it, describing only its borders.
- **`mark-tasks` moves to Implementation as an orchestrator**; the status `review` splits into `test_review` and `code_review` — rejected: staying in `spec-driven`, dissolving into independent skills.
- **`spec-check` becomes a script gate only; the semantic review moves to a new `spec-review`** — rejected: keeping both checks in one skill.
- **Every review of the pipeline runs in a separate agent with a clean context** and gets only the artifacts and criteria, no work history; without subagents the skill asks the user to run the review in a new session, and if the user refuses, it reviews in place and marks the report "review without isolation".
- **`spec-tasks` and `spec-branch` stay in `spec-driven`** — `tasks.json` is the exit artifact, `spec-branch` the handoff border. Order: slice -> test cases -> tasks -> branch.
- **Test cases live in separate files per slice, in a strict format, without line or char limits**; the agent proposes, the user approves; slice criteria get numbers so cases can reference them — rejected: a section inside the slice.
- **Scripts have one source in the root `scripts/` and an identical copy in every skill that needs it** (`check.mjs`, `retro-log.mjs`), a test asserts equality; other agents often install a single skill folder — rejected: relaxing the "inside the set" rule, a gate set, an npm package.
- **Misses go into one global append-only log per project, outside the repo, at an agent-neutral path (`$AGENT_RETRO_HOME`, else XDG state dir)**; only the script writes it — rejected: per-feature logs, two streams, the agent writing the file.
- **The `retro` set has two skills: `retro` processes the log, a capture skill fills it** — the capture skill's description makes the agent call it, so pipeline skills stay free of retro text and the set works on any stack — rejected: a Trace section in every pipeline skill.
- **A `miss` has no `severity`**: priority comes from the distance between the stage where the miss was made and where it was caught, and from who caught it — rejected: self-rating by the agent.
- **The log lives in `open`, `pending` and `sealed` files; a `retro-run` older than 180 days is deleted with all misses it processed, before each retrospective**; a foreign unfinished retrospective gives a warning and needs the user's confirmation — rejected: archive, copy-forward, timeouts.
- **The retrospective runs on request; fixes go to a mechanical check first, then a skill or template, then prose in an instruction file**; targets are detected automatically, the report is shown in chat and not stored.
- **Stage borders**: Specification exits on PASS of spec, slices, cases, `tasks.json` and the `spec-branch` commit; Implementation when every task is `done` (tests and code reviewed, user's ok); Confirmation on reviewed documentation, full review PASS and the user's ok. Work resumes from artifacts (statuses, gate results), not chat memory.
- **Delivery order of slices: `retro`, test cases, Implementation, Confirmation.**
- **Details of these decisions go to slices.**

## Open questions

## Acceptance criteria

- [ ] Every stage has entry, exit and return rules recorded in one place.
- [ ] `spec-check` only runs the script; `spec-review` does the semantic review of the spec; every review skill works from artifacts and criteria only.
- [ ] `spec-driven` produces test case files; the gate fails on a criterion without a case and on a dangling reference.
- [ ] `mark-tasks` in Implementation drives tests -> test review -> code -> code review and has a return transition.
- [ ] The Confirmation set has documentation, documentation review and full review skills.
- [ ] The log script writes only to the log, rejects lines over the limit, deletes expired data on `begin` and warns about a foreign `pending`; tests cover it.
- [ ] The capture skill logs a miss through the script when its triggers occur; pipeline skills do not mention it.
- [ ] `retro` shows a chat report with causes, fixes by priority and a recurrence check, applies fixes only after the user's ok and records a `retro-run`.
- [ ] The test of script copies passes.
- [ ] Scripts contain no agent-specific paths or variables (checked by a test).
- [ ] Plugin version is bumped, CHANGELOG and README are updated, `claude plugin validate .` passes.

## Slices

- [001-scripts-copies](slices/001-scripts-copies.md) — root `scripts/`, copies in skills, tests
- [002-retro-log](slices/002-retro-log.md) — log path, files, records, lifecycle
- [003-retro-process](slices/003-retro-process.md) — the skill `retro`: processing of the log
- [004-review-isolation](slices/004-review-isolation.md) — `spec-check` vs `spec-review`, isolated reviews
- [005-test-cases](slices/005-test-cases.md) — case files, format, gate, skills
- [006-stage-borders](slices/006-stage-borders.md) — entry, exit, return, stale
- [007-implementation-set](slices/007-implementation-set.md) — `mark-tasks` orchestrator, phase skills, statuses
- [008-confirmation-set](slices/008-confirmation-set.md) — documentation, reviews, final report
- [009-retro-log-cli](slices/009-retro-log-cli.md) — command line of `retro-log.mjs`, tag rule
- [010-retro-capture](slices/010-retro-capture.md) — the skill `retro-capture`
