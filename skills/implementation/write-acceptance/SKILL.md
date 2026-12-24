---
name: write-acceptance
description: Translate the Gherkin acceptance scenarios of a feature into executable acceptance tests, run them red and stop for the user's verification — the human gate before the feature's implementation continues. Executes the acceptance task (`kind: acceptance`, usually T1) of `mark-tasks` (todo -> implement). Use when asked to write the acceptance tests of a feature or when mark-tasks picks the acceptance task.
---

Turns the Gherkin scenarios of `docs/<feature>/acceptance.feature` into executable acceptance tests and leaves them failing. It writes acceptance tests only, never production code and no unit or integration tests: those belong to `implement-task`. Nothing of the feature is implemented yet, so a red run is the natural state of every test.

The user must verify the tests before the task continues: the acceptance tests are the contract every later task is measured against.

## Acceptance tests

An acceptance test is the executable form of a scenario `@s<N>`. Rules:

- It fully defines the behaviour the scenario describes; the code must meet it, never the other way round.
- It must fail here for the missing behaviour, not for a syntax, import or setup error. A test that has never failed tests nothing or tests what already exists.
- It goes through the entry point the scenario tags name; the same behaviour reached through another entry point must give the same result.
- After the user's ok it is untouchable for the implementing agent: editing it means the behaviour changed — that is a return to `spec-cases`, handled by `mark-tasks`.

## Inputs

- `docs/<feature>/acceptance.feature` and the spec;
- the project's test conventions: instruction files (`CLAUDE.md`, `AGENTS.md`, ...) and the existing tests (framework, folders, naming, helpers).

## Process

1. **Read.** The scenarios and the spec. Without a feature file: stop and ask the user — there is nothing to write tests from.
2. **Conventions.** Find the project's test framework and layout. None found: propose one and wait for the user's decision.
3. **Write.** One test per scenario, the scenario id in the test name (`s1`, `TC-s1` or the framework's closest form). `Given` is the setup, `When` the calls and actions in order, `Then` the assertion, through the entry the scenario tags name.
4. **List.** Append every created or changed test file to `docs/<feature>/acceptance-tests.txt`, one path per line, relative to the project root (create the file if missing). This list is what `spec-check` validates and `implement-task` runs.
5. **Red run.** Run the tests and save the run as a machine artifact `docs/<feature>/red-run.txt`: the lines `run at: <ISO date-time>`, `command: <the command>`, `exit code: <code>`, then the raw runner output verbatim. Every test must fail for the missing behaviour. Fix syntax, import or setup errors in the tests and re-run, rewriting the artifact. A test that already passes: it tests nothing or the behaviour exists — stop and ask the user.
6. **Human gate.** Show the user the tests and the red run (`scenario id -> test name -> failure`) and ask for an "ok" that the tests are correct. This "ok" is mandatory: nothing of the feature continues without it. Remarks: fix the tests and repeat the red run.

## Rules

- Never write or change production code in this task.
- A test asserts what the scenario's `Then` says, nothing more and nothing invented; a scenario that is unclear: ask, do not guess.
- Do not weaken an assertion to make a test fit or pass the gate.
- Touch only test files, test helpers, `acceptance-tests.txt` and `red-run.txt`.
- A FAIL of `review-task` on the tests is fixed here by these rules, the user in the loop for every change of an approved test; the fixes are recorded under the last `## Round` in `docs/<feature>/reviews/<task-id>.md`: `Fixes (write-acceptance):` and one `<place> — <what changed>` line per finding.
