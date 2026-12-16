---
name: spec-write
description: Create or refine a spec of one vertical feature or a tech-debt item `docs/<feature>/spec.md` from the template. First stage of the pipeline spec-write -> spec-check -> spec-review -> spec-cases -> cases-review -> spec-tasks -> spec-branch -> mark-tasks. Use when the user wants to start a new feature/tech-debt spec, write or edit spec.md, or says "write a spec", "start a feature".
---

First stage of the pipeline. Output: `docs/<feature>/spec.md` that passes `spec-check`. The agent decides nothing on the user's behalf: it proposes, asks, and writes down only what was confirmed.

One spec = one vertical behaviour: a single user-visible capability that flows through all layers of the application and can be observed in the running app. A layer, an aspect or a second behaviour is not a spec. If the work turns out bigger, propose splitting into several features.

## Where things live

- `docs/` is relative to the current project root (git repo root, otherwise cwd).
- Feature: `docs/<feature>/`, `<feature>` in kebab-case, no dates.
- Template: `templates/spec.md` in this skill's folder. Its comments explain how to fill each section. Read it in full before starting.
- Limit: ≤150 lines and ≤8000 characters, comments excluded.

## Dependency

Decisions are made via the `mattpocock-skills:grilling` skill. If it is not among the available skills, stop and ask the user to install it:
`claude plugin install mattpocock-skills@claude-plugins-official`.

## Asking questions

When a step runs grilling or asks for an "ok" and `AskUserQuestion` is in your tool list, ask through it; otherwise use the text format of `mattpocock-skills:grilling`.

- Tabs only for questions with clear options; open-ended questions are asked as text.
- A round of more than 4 questions goes in batches of 4 in dependency order; recompute the frontier after each batch.
- Recommended option first, labelled "(Recommended)".
- A tab question is self-contained: everything needed to decide (list, table, diff) is inside the question text, long material in the option `preview` (single-select only; in multi-select all of it goes into the question text). Text before the call is not shown to the user. This covers "ok" gates too.

## Process

1. **Feature.** Get the feature name. Propose a kebab-case folder name and ask for confirmation. If `docs/<feature>/spec.md` already exists, work with it: read it and continue from step 3.
2. **Skeleton.** Copy the template to `docs/<feature>/spec.md`, title `# <Name>`. Keep the comments for now: they are hints while filling in.
3. **Facts.** Gather project facts (code, existing docs, CLAUDE.md) yourself. Ask the user only about intent and decisions.
4. **Draft.** Fill sections with what the user has already said explicitly. Anything you would have to make up is not written as text but phrased as a question in "Open questions".
5. **Grilling.** Run `mattpocock-skills:grilling` over "Open questions" (and any gaps you see). After every round:
   - move confirmed answers to "Decisions" (`- **<decision>** — <why>.`) or the relevant section;
   - remove resolved questions from "Open questions";
   - add new questions raised by the answers.
   Repeat until "Open questions" is empty.
6. **Cleanup.** Remove all template comments.
7. **Check.** Run `spec-check` on `docs/<feature>/spec.md`. On FAIL show the reasons and propose fixes; edit only with consent. Over the limit: propose what to cut from scope or split into a separate feature; the user decides.
8. **Review.** After PASS run `spec-review` (a separate agent with a clean context). FAIL: show the findings, fix the spec with the user's consent, record the fixes under the last `## Round` in `docs/<feature>/reviews/spec.md` — `Fixes (spec-write):` and one `<place> — <what changed>` line per finding — then run `spec-check` and `spec-review` again.
9. **Gate.** Show the final spec (or the diff) and ask for an explicit "ok" to move on to `spec-cases`. No PASS, no review PASS and no "ok" means no next stage.

## Rules

- Only what the user explicitly confirmed goes into "Decisions". Your recommendation that has not been answered yet is not a decision.
- Do not invent requirements, scenarios or criteria. No data means a question.
- Grilling closes questions at acceptance altitude: not only behaviour, but the data the acceptance will assert on — example entities and their names/counts, visible sections, mock upstream payloads, document structure. "The user sees their data" is not closed; "the user sees demos X and Y" is.
- The spec describes "what and why" as one vertical behaviour: actor -> action -> observable result, through the user-facing entry point. Transport details, contracts, storage schemas are not spec material; mention them in one line, if at all.
- Write in the project's documentation language, short, no filler.
- Type `tech-debt`: "How it works" holds "now -> after" pairs instead of scenarios.
