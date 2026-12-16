---
name: review-docs
description: Review of the documentation of a feature against its code by a separate agent with a clean context. Step after write-docs of the confirmation stage. Use when asked to review the documentation or write-docs has finished.
---

Checks that the documentation matches the code. It only reviews: it never edits the documentation.

## Isolation

The author of an artifact checks it badly, so the review runs in a separate agent with a clean context and gets only the inputs below, never the history of the work — the review log is the one exception: the history of the reviews, not of the writing.

- Run the review in a subagent, a task or a new session, whichever the agent has. Pass exactly the inputs and the checks of this skill.
- No way to start a clean context: ask the user to open a new session and run `review-docs` there.
- The user refuses: review in place and write `isolation: no` as the last line of the result, so the report says "review without isolation".

## Inputs

- the diff of the documentation;
- the code it describes;
- the review log `docs/<feature>/reviews/docs.md`, when it exists: every earlier round with its findings and the fixes that answered them;
- the project's instruction files (`CLAUDE.md`, `AGENTS.md`, ...).

## What to check

- Every finding of the earlier rounds is resolved in the documentation itself, not only answered in the log; a fix that trades one finding for another is a new finding.
- Every statement in the documentation is true for the code: names, flags, paths, defaults, behaviour. Examples and commands work as written.
- Everything a reader needs to use or run the feature is there; nothing planned or not built is described.
- The documentation lives where and in the style the project's conventions say; no stray files.
- Links resolve; no leftovers of older text that now contradicts the new one.

## Result

PASS or FAIL on the first line, then one line per finding:

```
<artifact>:<place> — <problem>. <what to do>.
```

The last line is `isolation: yes` or `isolation: no`. FAIL when at least one finding blocks the full review. Show the result to the user as is. Append the result to the review log as the next round, by the format below.

## Review log

`docs/<feature>/reviews/docs.md` holds every round of this review. The review appends the next round: `## Round <N>`, N = the last round's number + 1 (1 when the file is created), then the result verbatim — verdict, findings, isolation line. The fixing skill (`write-docs`) appends only its `Fixes` block under the last round; a PASS round gets no fixes. Shape:

```markdown
# Review log: docs
## Round 1
FAIL
- README.md:Usage — <problem>. <what to do>.
isolation: yes

Fixes (write-docs):
- README.md:Usage — <what changed>.
## Round 2
PASS
isolation: yes
```
