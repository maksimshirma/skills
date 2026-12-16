---
name: spec-cases
description: Write the acceptance scenarios of a checked spec in Gherkin into `docs/<feature>/acceptance.feature` — observable behaviour through user-facing entry points; the agent proposes, the user approves. Step after spec-review of the pipeline spec-write -> spec-check -> spec-review -> spec-cases -> cases-review -> spec-tasks -> spec-branch -> mark-tasks. Use when the user asks for acceptance scenarios or says "write cases".
---

Input: a spec with PASS from `spec-check` whose acceptance criteria are numbered `AC<n>`. Output: `docs/<feature>/acceptance.feature` with PASS from `spec-check`. The Gherkin scenarios are the exact, formal behaviour of the feature — the clearest statement of the task the implementing agent gets. The agent proposes; nothing is written before the user's ok.

## Scenarios

A scenario formalizes one observable behaviour through a user-facing entry point (UI, API, CLI, webhook, ...). Scenarios stay at the system boundary: no functions, classes, storage internals. Unit and integration test design is not specified here — the implementing agent owns it.

## Script

`scripts/check.mjs` in this skill's folder is the gate (Node, no dependencies):

```bash
node <skill folder>/scripts/check.mjs docs/<feature>/acceptance.feature
```

## Gherkin format

The template is `templates/acceptance.feature`. One `Feature:` per feature; scenarios with tags and steps:

```
@api @ac1 @s1
Scenario: Order appears in the list
  Given an empty order list
  When the client creates an order with id 42
  Then the list contains the order 42
```

- Tags sit on the line directly above the scenario. Three kinds:
  - entry point, kebab-case (`@api`, `@ui`, `@cli`, `@webhook`, ...): the way the scenario reaches the system; every scenario needs at least one;
  - `@ac<N>`: the spec criteria the scenario proves; `covers` only existing criteria;
  - `@s<N>`: the scenario id, numbered `s1, s2...` in file order — tasks reference scenarios by it.
- Steps: `Given` (preconditions), `When` (observable actions in order), `Then` (assertable result); `And`/`But` continue the previous step. Every scenario needs at least one `Given`, one `When` and one `Then`.
- `Background:` before the first scenario may hold shared preconditions (no tags, not checked).
- Every criterion `AC<n>` of the spec is proved by at least one scenario.
- One behaviour reachable through several entry points needs a scenario per entry point, or a decision recorded in "Decisions" why one is enough — the system must behave the same through every way in.

## Asking questions

When a step asks for an "ok" and `AskUserQuestion` is in your tool list, ask through it; otherwise use plain text.

- A tab question is self-contained: everything needed to decide (the scenario list) is inside the question text, long material in the option `preview` (single-select only). Text before the call is not shown to the user.
- Recommended option first, labelled "(Recommended)".

## Process

1. **Entry gate.** `spec-check` on spec.md. FAIL, open questions or criteria without `AC<n>` numbers: stop and suggest going back to `spec-write`.
2. **Proposal.** Read the spec and, if needed, the project code. Propose the scenarios as a table: id, title, entry tags, covers, Given, When, Then. Prove each criterion with at least one scenario; add error and boundary scenarios the spec names; invent no behaviour.
3. **Agreement.** Show which scenario proves which criterion. Put forks (granularity, entry points, what to merge) to the user as questions. Write nothing until an explicit "ok" on the list.
4. **Writing.** Create `docs/<feature>/acceptance.feature` from the template; ids `@s1, @s2...` in order.
5. **Check.** Run the script on the file. FAIL: show the reasons, propose a fix, edit with consent.
6. **Self-check.** Over every scenario: (a) would each `Then` fail on a wrong implementation — name one wrong behaviour it catches; (b) every concrete value comes from the spec; (c) each `Then` says where it is observed. Findings fixed here cost one edit; the same findings in review cost a round.
7. **Next.** Review with `cases-review`, then `spec-tasks`.
8. **Rework.** After a FAIL from `cases-review`: for each finding, name its class and sweep the whole file for other instances of that class; never patch the letter of a finding without simulating the changed `Then` against a wrong implementation; re-run the self-check over the entire file, not only the flagged lines. Record the fixes under the last `## Round` in `docs/<feature>/reviews/cases.md`: `Fixes (spec-cases):` and one `<place> — <what changed>` line per finding.

## Rules

- A scenario introduces nothing that is not in the spec. Need something outside — put it into the spec first, with the user's consent.
- A scenario stays at the system boundary: no internals, no test implementation details.
- Each `Then` names an exact expectation: concrete values, identifiers or counts taken from the spec ("the list contains exactly two orders: 42 and 43"), not vague verbs ("shows the data", "corresponds to the section", "README exists"). Cardinality is explicit: "exactly two", never "both" or "the demos".
- For every `Then`, name where exactly it is observed (which screen, response, document, entry point). An internal invariant with no boundary view needs a spec Decision defining an observable proxy (admin entry point, log line, derived visible effect) — and the proxy scenario carries that entry tag; otherwise it is out of scope.
- Unclear what a criterion means — ask, do not guess.
- Edit or delete existing scenarios only when the user asks.
