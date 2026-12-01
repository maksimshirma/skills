---
name: write-tests
description: Write the tests of one task from its test cases and run them to see them fail. Test phase of the implementation stage, called by `mark-tasks` (todo -> tests). Use when asked to write the tests of a task or of a case file.
---

Turns the test cases of one task into tests. It writes tests only, never production code, and leaves them failing: they are the specification of behaviour the code has to meet.

## Inputs

- the task from `docs/<feature>/tasks.json` (`goal`, `criteria`, `cases`);
- the cases file `docs/<feature>/cases/NNN-*.md` and the slice it belongs to;
- the project's test conventions: instruction files (`CLAUDE.md`, `AGENTS.md`, ...) and the existing tests (framework, folders, naming, helpers).

## Process

1. **Read.** Take the cases named in the task's `cases`. Without cases: stop and ask the user (the tests would have no source).
2. **Conventions.** Find the project's test framework and layout. None found: propose one and wait for the user's decision.
3. **Write.** One test per case. Put the case id in the test name (`TC-001-2`) so the test is traceable. Follow the case: `given` is the setup, `steps` are the calls and actions in order, `expected` is the assertion. `level` decides the kind: `unit` calls code directly, `integration` goes through real collaborators, `e2e` goes through the user-facing entry point.
4. **Red run.** Run the new tests. They must fail because the behaviour is missing, not because of a syntax, import or setup error. Fix such errors in the tests.
5. **Report.** A list `case id -> test name -> red result` with the failure message of each test. A test that already passes: say so, it tests nothing or the behaviour exists, and ask the user.

## Rules

- Never write or change production code in this phase.
- A test asserts what the case's `expected` says, nothing more and nothing invented; a case that is unclear: ask, do not guess.
- Do not weaken an assertion to make a test pass or to fit the code.
- Touch only test files and test helpers.
