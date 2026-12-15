---
name: spec-branch
description: Put a feature's planning files into their own branch and worktree — create a branch from the default branch, a worktree next to the repo, move `docs/<feature>/` there and make it the first commit. Step between spec-tasks and mark-tasks of the pipeline spec-write -> spec-check -> spec-review -> spec-cases -> cases-review -> spec-tasks -> spec-branch -> mark-tasks. Use when the user asks to start a feature branch or worktree for a spec, or to commit the spec, acceptance scenarios and tasks.
---

Step between `spec-tasks` and `mark-tasks`; the first commit is the handoff of the feature to the implementing agent. Input: `docs/<feature>/` with `spec.md`, `acceptance.feature` (a tech-debt feature may have none) and `tasks.json`. Output: branch `feat/<feature>` in a worktree whose first commit holds only `docs/<feature>/`.

If `<feature>` is not named, ask (suggest the folders under `docs/` that have a `tasks.json`).

## Asking questions

When a step asks for an "ok" and `AskUserQuestion` is in your tool list, ask through it; otherwise ask as text. A tab question is self-contained: everything needed to decide is inside the question text, long material in the option `preview` (single-select only). Text before the call is not shown to the user.

## Process

1. **Gate.** Run `spec-check` on `docs/<feature>/spec.md`, `acceptance.feature` (when it exists) and `tasks.json`. Any FAIL: stop and suggest going back to the stage that owns the file. Make no git changes.
2. **Base branch.** Detect the default branch: `git symbolic-ref --short refs/remotes/origin/HEAD`, else `master`, else `main`. Not detected: ask.
3. **Names.** Read the spec "Type". Branch: `feat/<feature>` for `feature`, `chore/<feature>` for `tech-debt`. Worktree: `../<repo>-<feature>`, `<repo>` is the basename of the git root folder.
4. **Conflicts.** Stop and ask, never overwrite, if: the branch exists (`git rev-parse --verify`), the worktree path exists or is registered (`git worktree list`), or `git ls-files docs/<feature>` is not empty (already committed).
5. **Ok.** Ask for "ok" in one self-contained question: base branch, branch, worktree path, the file list of `docs/<feature>/` and the commit message. Change nothing before the "ok".
6. **Create.** `git worktree add -b <branch> <path> <base>`.
7. **Move.** Move `docs/<feature>/` from the main checkout into `<path>/docs/<feature>/` (move, not copy). Nothing stays in the main checkout.
8. **Commit.** In the worktree: `git add docs/<feature>` and commit only that folder. Message: `docs(<feature>): add spec, acceptance scenarios and tasks`, body lists the files; end it with the attribution lines the environment requires.
9. **Report.** Branch, worktree path, commit hash. Tell the user to open a session in the worktree and run `mark-tasks` there. Do not switch the session or change the working directory.

## Rules

- Never run git commands that change state before the user's "ok" (step 5).
- Never touch files outside `docs/<feature>/`; never force, reset or delete branches or worktrees.
- Failure after step 6 (move or commit): report the exact state and ask; do not clean up on your own.
