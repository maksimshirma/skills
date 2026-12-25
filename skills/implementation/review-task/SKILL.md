---
name: review-task
description: Review of the work of one task — the acceptance tests and the code — against the spec, the Gherkin scenarios and the freedom map, by a separate agent with a clean context. Review phase of the implementation stage, called by `mark-tasks` (implement -> review). Use when asked to review a task or its implement phase has finished.
---

Checks the work against what was agreed. For the acceptance task the code block is empty: only the tests are reviewed. It only reviews: it never edits them.

## Isolation

The author of an artifact checks it badly, so the review runs in a separate agent with a clean context and gets only the inputs below, never the history of the work — the review log is the one exception: the history of the reviews, not of the writing.

- Run the review in a subagent, a task or a new session, whichever the agent has. Pass exactly the inputs and the checks of this skill.
- No way to start a clean context: ask the user to open a new session and run `review-task` there.
- The user refuses: review in place and write `isolation: no` as the last line of the result, so the report says "review without isolation".

## Inputs

- the spec `docs/<feature>/spec.md` and the scenarios `docs/<feature>/acceptance.feature`;
- the acceptance tests: the files listed in `docs/<feature>/acceptance-tests.txt`;
- the implement report (the green run; the red run is the artifact `docs/<feature>/red-run.txt`);
- the review log `docs/<feature>/reviews/<task-id>.md`, when it exists: every earlier round with its findings and the fixes that answered them;
- the diff of the code;
- the freedom map, `docs/<feature>/approvals.txt` and the project's instruction files (`CLAUDE.md`, `AGENTS.md`, ...).

## What to check

- Every finding of the earlier rounds is resolved in the work itself, not only answered in the log; a fix that trades one finding for another is a new finding.

### Acceptance tests

- Every scenario of the feature has a test, found by its `@s<N>` id; no scenario is skipped or merged away.
- Each test follows its scenario: `Given` is the setup, `When` performed in order, the assertions match `Then`, the test goes through the entry the scenario tags name.
- The red evidence exists as the artifact `docs/<feature>/red-run.txt` (the saved red run of `write-acceptance`), failing for the missing behaviour, not for a setup or import error; a missing, green or rewritten-to-pass artifact is a finding.
- No accommodation of the code: no softened assertion, no mock of the thing under test, no lost negative case, no assertion that only checks "does not crash", no expected value copied from the implementation.
- No acceptance test checks behaviour no scenario asks for.
- The approved acceptance tests are unchanged; a change means a return via `mark-tasks`, not a fix here.

### Code

- The code does the task's `goal` and meets its `criteria`; it matches the spec's "Decisions".
- Review from the invariants and the acceptance criteria: where could this code break what must never change? Agent code is clean and well organized, so best practices say nothing — look at the boundaries, security and additions the agent made on its own.
- The tests pass and were not changed to fit the code.
- Nothing is done outside the feature's scope: no extra features, no unrelated refactoring.
- The freedom map holds: run the zones check from the project root (`node <mark-tasks skill folder>/scripts/check.mjs zones docs/<feature>`, `--base <rev>` over committed work) — it must PASS; yellow-zone files additionally need the green acceptance run in the report, and every approvals.txt line must trace back to a real user approval. A file outside the task's area is a sign of drift.
- The map sets `canonical:`: does the code follow the reference's form — decreasing abstraction, stepdown? Name deviations line by line; structural patterns only, below that altitude is the formatter's business.
- The agent's own unit and integration tests show none of the accommodation patterns either.
- The code follows the project's conventions and instruction files; no secrets, no obvious security problem, no dead or duplicated code introduced.
- A result the agent was surely confident about still has to be correct: check the logic, not the explanation.

## Result

PASS or FAIL on the first line, then findings in two groups — `Acceptance tests:` and `Code:` — one line per finding:

```
<artifact>:<place> — <problem>. <what to do>.
```

The last line is `isolation: yes` or `isolation: no`. FAIL when at least one finding blocks `done`. Show the result to the user as is. Append the result to the review log as the next round, by the format below.

## Review log

`docs/<feature>/reviews/<task-id>.md` holds every round of this task's review. The review appends the next round: `## Round <N>`, N = the last round's number + 1 (1 when the file is created), then the result verbatim — verdict, findings, isolation line. The fixing skill (`implement-task`, or `write-acceptance` for the acceptance task) appends only its `Fixes` block under the last round; a PASS round gets no fixes. Shape:

```markdown
# Review log: T3
## Round 1
FAIL
Acceptance tests:
Code:
- src/auth.ts:42 — <problem>. <what to do>.
isolation: yes

Fixes (implement-task):
- src/auth.ts:42 — <what changed>.
## Round 2
PASS
isolation: yes
```
