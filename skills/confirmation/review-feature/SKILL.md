---
name: review-feature
description: Full review of a finished feature by a separate agent with a clean context, ending with a report in which every check cites the spec provision and the evidence (code place, test, command output). Last step of the confirmation stage. Use when asked for the final or full review of a feature.
---

Checks the whole result against the spec. It only reviews: it never edits anything. The report at the end is the proof of work: the user verifies each line through its links.

## Isolation

The author of an artifact checks it badly, so the review runs in a separate agent with a clean context and gets only the inputs below, never the history of the work.

- Run the review in a subagent, a task or a new session, whichever the agent has. Pass exactly the inputs and the checks of this skill.
- No way to start a clean context: ask the user to open a new session and run `review-feature` there.
- The user refuses: review in place and mark the report "review without isolation" (`isolation: no`).

## Inputs

- `docs/<feature>/spec.md`, `acceptance.feature`, `acceptance-tests.txt` and `tasks.json`;
- the whole diff of the feature, including the documentation;
- the project's instruction files and its checks (tests, typecheck, lint).

## Checks

1. Every acceptance criterion of the spec is met, with evidence: a test, a command, a place in code.
2. Every Gherkin scenario has a green acceptance test.
3. The project's checks (tests, typecheck, lint) are green; run them, do not trust a past run.
4. The documentation matches the code.
5. There is no `stale.txt` content, no open questions, every task is `done`.
6. The diff holds nothing outside the feature's scope.
7. Every rule of the project's instruction files (`CLAUDE.md`, `AGENTS.md`, ...) holds: each rule is either verified by a command you ran or cited with evidence (`file:line`) in this report. A rule with neither counts as not done.
8. A smell scan artifact exists: `docs/<feature>/smell.txt`, written by the script below. Its findings are refactor task candidates for the report, each citing the artifact; a missing artifact counts as not done, findings themselves never turn the verdict.

## Smell scan

`scripts/smell.mjs` in this skill's folder (Node, no dependencies). Run from the project root:

```bash
node <skill folder>/scripts/smell.mjs docs/<feature>                          # autodetects jscpd (.jscpd.json or a "jscpd" key in package.json)
node <skill folder>/scripts/smell.mjs docs/<feature> -- <scanner command>    # any stack's scanner, explicit
```

It saves the raw scanner output to `docs/<feature>/smell.txt`; no scanner configured is recorded as a loud skip in the same artifact. The scanner is the project's own business: thresholds and config live in the project, not in this plugin.

Checks beyond these are the project's own business and come from its instruction files.

## Report

The review ends with a markdown report that lists every check with its result and evidence. A check without evidence counts as not done. Format:

```
# Full review: <feature>
Verdict: PASS | FAIL        isolation: yes | no

| # | Check | Result | Evidence |
|---|---|---|---|
| 1 | Acceptance criteria | met / not met / not done | see below |
...

## 1. Acceptance criteria
- AC1 — [spec](docs/<feature>/spec.md#acceptance-criteria): "<criterion>" — met — `src/file.ts:42`, scenario `s1` test (`test/file.test.ts:17`), command `npm test` -> 12 passed
```

Every item links to the spec provision (file and anchor) and to the evidence (`file:line`, a test, or a command with its output), so the user can check each one. FAIL when any check is not met or not done.

## After the review

- Show the report to the user as is and ask for an explicit "ok"; the stage ends only with it.
- A code defect goes back to the implementation stage (`mark-tasks`, return rule), a spec defect to the specification stage.
- With the "ok" given, suggest a retrospective (`retro`) if it is available.
