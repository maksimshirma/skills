# 003 Obsidian integration

## Source

- [Scope](../spec.md#scope)
- [Decisions](../spec.md#decisions)

## Aspect boundary

How notes are written into the vault and how CLI availability is checked. What goes into a note is 001, which notes are needed is 002.

## Summary

The skill works through the official Obsidian CLI. The CLI needs Obsidian 1.12+, a running app and the "Command line interface" option on. If the CLI is unavailable the agent stops and tells how to enable it; there is no fallback to direct file writes. A custom plugin is built only if a concrete gap in the CLI shows up.

## Details/contract

CLI facts (obsidian.md/help/cli):
- Enable: Settings -> General -> Command line interface, then follow the registration prompt.
- `obsidian create path=<folder/note.md> content=<text>`: creates a note at an exact path from the vault root; `\n` in content is a newline; `overwrite` replaces an existing file; `template=<name>` applies a template of Obsidian's Templates plugin.
- `obsidian vault=<name> <command>`: vault selection, first parameter.
- `obsidian file path=<path>`, `obsidian files folder=<path>`: info and listing.
- The docs list no command for creating a folder or checking that a file exists.

## Decisions

- **`obsidian create path=...` is assumed to create missing folders; the first task verifies it on the real CLI, a failed check reopens the question (a custom plugin may be needed)** — the docs list no folder command; verification is deferred to implementation.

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
