---
name: spec-slice
description: Split a checked `docs/<feature>/spec.md` into slices `slices/NNN-<aspect>.md` — short digests of important aspects (transport, contract, storage...). Second stage of the pipeline spec-write -> spec-check -> spec-review -> spec-slice -> spec-cases -> cases-review -> spec-tasks -> spec-branch -> mark-tasks. Use when the user asks to slice a spec or split a spec into aspects.
---

Second stage. Input: `docs/<feature>/spec.md` with PASS from `spec-check`. Output: a set of slices, each with PASS, and a filled "Slices" section in the spec.

## Where things live

- Slices: `docs/<feature>/slices/NNN-<aspect>.md`. NNN is a three-digit number (001, 002...) continuing the existing numbering; the aspect is kebab-case.
- Template: `templates/slice.md` in this skill's folder. Its comments explain how to fill each section. Read it in full before starting.
- Slice limit: ≤60 lines and ≤3000 characters, comments excluded.

## Dependency

`mattpocock-skills:grilling`. If it is not among the available skills, stop and ask to install it: `claude plugin install mattpocock-skills@claude-plugins-official`.

## Asking questions

When a step runs grilling or asks for an "ok" and `AskUserQuestion` is in your tool list, ask through it; otherwise use the text format of `mattpocock-skills:grilling`.

- Tabs only for questions with clear options; open-ended questions are asked as text.
- A round of more than 4 questions goes in batches of 4 in dependency order; recompute the frontier after each batch.
- Recommended option first, labelled "(Recommended)".
- A tab question is self-contained: everything needed to decide (list, table, diff) is inside the question text, long material in the option `preview` (single-select only; in multi-select all of it goes into the question text). Text before the call is not shown to the user. This covers "ok" gates too.

## Process

1. **Entry gate.** Run `spec-check` on spec.md. FAIL: stop and suggest going back to `spec-write`. The spec is expected to have passed `spec-review`.
2. **Proposal.** Read the spec and, if needed, the project code (gather facts yourself). Propose the slice list as one table: number, name, aspect boundary (one line), source spec sections. A slice is an aspect, not a task: "transport", "API contract", "storage", "UI flow" — not "add a button".
3. **Grilling the split.** Agree on the slice set, boundaries and order via `mattpocock-skills:grilling`. Write nothing to files until the user confirms the list.
4. **Writing.** For each confirmed slice: copy the template, fill it from the spec and the user's answers. Anything you would have to make up (formats, fields, error codes, edge behaviour) goes to the slice's "Open questions", not into the text.
5. **Grilling each slice.** Close each slice's "Open questions" via grilling; confirmed answers go to "Decisions" or "Details/contract". If an answer changes the feature itself (new requirement, shifted scope), first propose a spec.md edit and re-check it with `spec-check`.
6. **Cleanup and check.** Remove template comments, leave "Tasks" empty. Run `spec-check` on every slice. FAIL: show the reasons, propose fixes, edit with consent. Over the limit: propose splitting the slice in two; the user decides.
7. **Linking.** Fill the spec's "Slices" section (`- [NNN-<aspect>](slices/NNN-<aspect>.md) — <what it covers>`), re-check the spec with `spec-check`.
8. **Gate.** Summary: slice list with PASS status. Ask for an "ok" to move on to `spec-cases`. While any slice FAILs or has open questions, do not move on.

## Rules

- A slice refines the spec but does not extend it. A new requirement goes into the spec first, with the user's consent.
- Number the slice's acceptance criteria `AC1`, `AC2`... (`- [ ] AC1: <statement>`): test cases refer to them.
- Only what the user explicitly confirmed goes into "Decisions".
- Slices do not duplicate each other: shared content lives in the spec, aspect-specific content in exactly one slice.
- Never renumber existing slices; delete or rename a slice only when the user asks.
