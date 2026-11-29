# 002 Spec branch skill

## Source

- [Scope](../spec.md#scope)
- [How it works](../spec.md#how-it-works)
- [Decisions](../spec.md#decisions)
- [Acceptance criteria](../spec.md#acceptance-criteria)

## Aspect boundary

The new skill `skills/spec-driven/spec-branch/SKILL.md`: gate, branch, worktree, moving the feature folder, first commit. Registration in plugin and README is 003; `mark-tasks` behaviour is 003.

## Summary

After `spec-tasks`, the user runs `spec-branch`. It checks all planning files, proposes branch, worktree path and commit message, waits for "ok", then creates the branch from the default branch and a worktree, moves `docs/<feature>/` there and makes the first commit.

## Details/contract

Steps, in order:
1. `spec-check` on spec, slices, tasks. Any FAIL: stop.
2. Detect the default branch (origin/HEAD, else master/main); ask if undetected.
3. Compute branch `feat/<feature>` (`chore/<feature>` for tech-debt, by spec "Type") and worktree `../<repo>-<feature>`.
4. Stop and ask if the branch or worktree exists, or if `docs/<feature>/` is already committed.
5. Ask "ok" in a self-contained question: branch, worktree path, files and commit message are inside the question text, not in text before it.
6. Create branch and worktree, move `docs/<feature>/` into it, commit `docs(<feature>): add spec, slices and tasks` (body lists files), only that folder.
7. Tell the user the worktree path; do not switch the session.

## Decisions

- **`<repo>` is the basename of the git root folder** — no extra question; rejected: asking the full path.
- **Branch and worktree are created with `git worktree add -b <branch> <path> <base>`** — exact path and base; rejected: `EnterWorktree`.
- **The skill does not switch the session; it tells the user the worktree path** — `mark-tasks` runs in a session opened there.

## Open questions



## Acceptance criteria

- [ ] `skills/spec-driven/spec-branch/SKILL.md` exists with the steps above.
- [ ] A `spec-check` FAIL stops the skill before any git change.
- [ ] Nothing changes before the user's "ok"; the question itself contains branch, path, files and commit message.
- [ ] Branch is created from the detected default branch with the right prefix.
- [ ] Worktree is `../<repo>-<feature>`; the first commit has the agreed message and only `docs/<feature>/`.
- [ ] `docs/<feature>/` is gone from the main checkout.
- [ ] Existing branch, worktree, or committed folder stops the skill with a question.

## Tasks

- T2 — Write spec-branch skill
