---
name: spec-cases
description: Write the test cases of a checked slice into `docs/<feature>/cases/NNN-<aspect>.md` — the agent proposes, the user approves. Step after spec-slice of the pipeline spec-write -> spec-check -> spec-review -> spec-slice -> spec-cases -> cases-review -> spec-tasks. Use when the user asks for test cases of a slice or says "write cases".
---

Input: a slice with PASS from `spec-check` whose acceptance criteria are numbered `AC<n>`. Output: `docs/<feature>/cases/NNN-<aspect>.md` with PASS from `spec-check`. Cases are not stored in the slice, so the slice limits do not apply and the number of cases is unlimited. The agent proposes; nothing is written before the user's ok.

## Script

`scripts/check.mjs` in this skill's folder is the gate (Node, no dependencies):

```bash
node <skill folder>/scripts/check.mjs docs/<feature>/cases/NNN-<aspect>.md
```

## Case format

The template is `templates/cases.md`. A case is a block; the file is named like its slice.

```
### TC-NNN-<k> <title>
- covers: AC1, AC2
- level: unit
- given: <precondition>
- steps:
  1. <observable action>
  2. <observable action>
- expected: <observable result>
```

- Keys in this order, all required. `level` is `unit`, `integration` or `e2e`; the gate prints the number of cases per level, so a skew is visible.
- `steps` is an ordered list, one observable action per step, no code. `expected` is a result a test can assert.
- Every criterion `AC<n>` of the slice is covered by at least one case; `covers` names only existing criteria.

## Asking questions

When a step asks for an "ok" and `AskUserQuestion` is in your tool list, ask through it; otherwise use plain text.

- A tab question is self-contained: everything needed to decide (the case list) is inside the question text, long material in the option `preview` (single-select only). Text before the call is not shown to the user.
- Recommended option first, labelled "(Recommended)".

## Process

1. **Entry gate.** `spec-check` on the slice and on spec.md. FAIL, open questions or criteria without `AC<n>` numbers: stop and suggest going back to `spec-slice`.
2. **Proposal.** Read the slice, the spec and, if needed, the project code. Propose the cases as a table: id, title, level, covers, given, steps, expected. Cover each criterion with at least one case; add error and boundary cases that the slice's contract names; invent no behaviour.
3. **Agreement.** Show which case covers which criterion. Put forks (level, granularity, what to merge) to the user as questions. Write nothing until an explicit "ok" on the list.
4. **Writing.** Create `docs/<feature>/cases/NNN-<aspect>.md` from the template; ids continue `TC-NNN-1`, `TC-NNN-2`...
5. **Check.** Run the script on the file. FAIL: show the reasons, propose a fix, edit with consent.
6. **Next.** Review with `cases-review`, then `spec-tasks`.

## Rules

- A case introduces nothing that is not in the slice or the spec. Need something outside — put it into the slice or the spec first, with the user's consent.
- Unclear what a criterion means — ask, do not guess.
- Edit or delete existing cases only when the user asks.
