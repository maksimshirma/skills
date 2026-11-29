# 001 Grilling tabs

## Source

- [Scope](../spec.md#scope)
- [How it works](../spec.md#how-it-works)
- [Decisions](../spec.md#decisions)
- [Acceptance criteria](../spec.md#acceptance-criteria)

## Aspect boundary

Grilling rules inside `spec-write`, `spec-slice`, `spec-tasks`. The `mattpocock-skills:grilling` skill is not changed. Registration and release belong to 003.

## Summary

Where a skill runs `mattpocock-skills:grilling`, questions with clear options are asked through the tabbed-question tool (`AskUserQuestion`) when the agent has it. Without the tool, the grilling text format is used. The grilling logic (rounds, frontier, recommendations) stays; only the delivery changes.

## Details/contract

- Tool available: questions with clear options go in tabs; open-ended questions go as text.
- Tool unavailable: current text format of `mattpocock-skills:grilling`.
- A round of more than 4 questions is cut into batches of 4 in dependency order; the frontier is recomputed after each batch.
- The recommended option is first, labelled "(Recommended)".
- A tab question is self-contained: the material for the decision (task list, slices, diff) is in the question text, long material in the option `preview` (single-select only; in multi-select questions all material goes into the question text). Text before the call is not shown to the user.
- The rule covers every tab question and the "ok" gates of `spec-write`, `spec-slice`, `spec-tasks`.

## Decisions

- **The rule is one paragraph repeated in each of the three SKILL.md files** — skills stay self-contained; rejected: a shared file in the set.
- **Tool availability = `AskUserQuestion` is in the agent's tool list; no trial call** — no error shown to the user; rejected: try and fall back.
- **Tab questions are self-contained, "ok" gates included; material goes in the question or `preview`, never in preceding text** — the user sees only the question window; rejected: a file with a link.

## Open questions



## Acceptance criteria

- [ ] `spec-write`, `spec-slice`, `spec-tasks` each state the tab rule where they call grilling.
- [ ] Each states the text fallback when the tool is unavailable.
- [ ] Each states batches of 4 and recommended option first.
- [ ] Each states that open-ended questions are asked as text.
- [ ] Each states that tab questions, "ok" gates included, carry their material inside the question or `preview`; multi-select has no `preview`, so material goes into the question text.

## Tasks

- T1 — Tab rule in grilling skills
