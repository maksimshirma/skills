---
name: write-docs
description: Update the project's own documentation for a finished feature (README, docs, API docs, CHANGELOG, code comments) by the project's conventions, then stop for the user's ok. First step of the confirmation stage, after every task is done. Use when asked to document a feature or "update the docs".
---

Documents what was built, in the places the project already keeps its documentation. It creates no files in `docs/<feature>/`: the feature folder holds the spec, not the documentation.

## Inputs

- the spec, `acceptance.feature` and `tasks.json` of `docs/<feature>/` (what was built and why);
- the diff of the feature;
- the project's instruction files (`CLAUDE.md`, `AGENTS.md`, ...) and its existing documentation.

Entry: every task of the feature is `done`. Not so: stop and say what is left.

## Process

1. **Conventions.** Find where and how the project documents things (README, a docs folder, API reference, CHANGELOG, comments, docstrings) and its style. No conventions found: ask the user where and how to document; do not invent a structure.
2. **Scope.** List the documents the feature touches: what a reader needs to know to use, run or change what was built. Show the list to the user when it is not obvious.
3. **Write.** Edit those documents in the project's style: describe the behaviour as it is in the code, with names, flags and examples copied from the code, not from memory.
4. **Check.** Run what can be run: examples, commands, links, the documentation build if the project has one.
5. **Ok.** Show the diff of the documentation and stop for the user's explicit "ok". Remarks: fix and show again.

## Rules

- Document only what the code does now; no plans, no behaviour that was not built.
- Create new documents only where the project's conventions ask for them.
- Never change code in this step; a code defect found on the way goes back to the implementation stage.
- After a FAIL of `review-docs`: fix by these rules and record the fixes under the last `## Round` in `docs/<feature>/reviews/docs.md`: `Fixes (write-docs):` and one `<place> — <what changed>` line per finding.
- Commit only when the user asks.
