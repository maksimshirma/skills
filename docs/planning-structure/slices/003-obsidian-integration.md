# 003 Obsidian integration

## Source

- [Scope](../spec.md#scope)
- [Decisions](../spec.md#decisions)

## Aspect boundary

How notes are written into the vault and how CLI availability is checked. What goes into a note is 001, which notes are needed is 002.

## Summary

The skill works through the official Obsidian CLI. It needs Obsidian 1.12+, a running app and the option Settings -> General -> Command line interface. If the CLI is unavailable the agent stops and tells how to enable it; there is no fallback to direct file writes. No plugin is needed: the CLI covers it.

## Details/contract

Verified on Obsidian 1.12.7:
- `obsidian vault=<name> create path=<dir/note.md> content=<text>` creates missing parent folders; `\n` in `content` is a newline; Cyrillic, quotes, `[[..]]`, `{{..}}` are kept; no content gives an empty file.
- A literal `\n` cannot be written (always a newline); `\\` stays two backslashes.
- Without `overwrite` an existing path is not replaced but duplicated as `<note> 1.md` (exit 0): create only notes the script reported missing.
- Availability: `obsidian vault=<name> files folder=<planningDir> total` prints an integer (`0` for a missing folder). An unknown vault prints `Vault not found.` with exit 0, so a non-integer output counts as unavailable, like a non-zero exit or a missing binary; app closed is untested.
- Pass `content=` as one argv element (no shell quoting).

## Decisions
- **`obsidian create path=...` is assumed to create missing folders; the first task verifies it on the real CLI, a failed check reopens the question (a custom plugin may be needed)** — verified on the real CLI (see Details).
- **Before creating, the agent runs a non-modifying CLI command (`obsidian vault=<name> files folder=<planningDir> total`); an error or "command not found" stops the run with: enable Settings -> General -> Command line interface, Obsidian 1.12+ is needed, the app must be running** — the exact command is verified at implementation.
- **Existing notes are detected by the script (read-only `fs`), not by the CLI; the CLI only creates, never with `overwrite`** — the docs list no existence-check command.
- **The skill reads the template file itself and passes the substituted text via `content=`; `template=` is not used** — our placeholders and `templatesDir` stay independent of Obsidian's Templates plugin.
- **Vault root is the nearest ancestor of the current directory containing `.obsidian`; the CLI vault name is that folder's name; `.planning.json` is read from that root; no such ancestor: stop and report** — no extra config key.

## Open questions

## Acceptance criteria

- [ ] Every note is created through the Obsidian CLI; the agent writes no vault files directly.
- [ ] With the CLI unavailable nothing is created and the message names the setting to enable.
- [ ] No existing note is overwritten (`overwrite` is never passed).

## Tasks

- T6 — Verify Obsidian CLI behaviour
- T7 — SKILL.md: procedure
