---
name: create-structure
description: Create the planning structure of a year in an Obsidian vault, or add the missing notes to an existing year - year note, four quarter notes and a week note per Monday, built from the user's templates through the Obsidian CLI. Use when the user asks to create a new planning year, extend a year, or create year/quarter/week plan notes.
---

Creates the empty skeleton of a planning year. The agent does not fill the notes: no goals, milestones or tasks, only template text with placeholders replaced.

## Requirements

- Obsidian 1.12+ with the CLI on: Settings -> General -> Command line interface. The app must be running.
- Node (the planner script has no dependencies).
- Templates for year, quarter and week notes in the vault (see Config). A missing template is not fatal: the note is created empty with a warning.

## Config

Optional `.planning.json` in the vault root (the vault root is the nearest parent of the current directory that has `.obsidian`). No file means defaults; any key may be omitted.

```json
{
  "planningDir": "Planning",
  "templatesDir": "_resources/templates",
  "templates": { "year": "year-plan", "quarter": "quarter-plan", "week": "week-plan" }
}
```

- `planningDir`, `templatesDir`: relative to the vault root.
- Template file = `<templatesDir>/<name>.md`.
- A malformed config stops the run with an error; defaults are never substituted silently.

## Layout

```
<planningDir>/<YYYY>/plan.md
<planningDir>/<YYYY>/q<N>/q<N>.md
<planningDir>/<YYYY>/q<N>/w<K>.md
```

A week starts on Monday and belongs to the quarter that contains its Monday; `w1` is the first week whose Monday is on or after the 1st day of the quarter. The layout is not configurable.

## Placeholders

Put these in your templates; the script replaces them, everything else (including Obsidian's `{{date}}`) stays as is.

| Placeholder | Value | Available in |
|---|---|---|
| `{{year}}` | `2027` | year, quarter, week |
| `{{quarter}}` | `q1` | quarter, week |
| `{{week}}` | `w1` | week |
| `{{quarters}}` | `  - "[[q1]]"` ... `  - "[[q4]]"`, four lines | year |

Write `quarters:` on its own line and `{{quarters}}` below it. An unavailable placeholder stays in the note and gives a warning. A literal `\n` or `\t` cannot be written into a note (the CLI turns it into a newline or tab).

## Procedure

1. **Year.** Get the four-digit year from the user; ask if it is missing.
2. **Plan.** From any directory inside the vault run `node <this skill's folder>/scripts/plan.mjs <YYYY>`. It only reads the vault and prints JSON: `vault` (`root`, `name`), `config`, `notes` (missing notes: `path`, `kind`, `content`, `warnings`), `skipped` (existing notes). On a non-zero exit show the error (no vault found, malformed config, bad year) and stop; create nothing.
3. **Nothing to create.** If `notes` is empty, go to the report.
4. **CLI check.** Run `obsidian vault=<name> files folder=<planningDir> total`. The output must be an integer. A missing binary, a non-zero exit or any other output (e.g. `Vault not found.`) means unavailable: create nothing and tell the user to enable Settings -> General -> Command line interface (Obsidian 1.12+, app running).
5. **Create.** For every entry of `notes` run `obsidian vault=<name> create path=<path> content=<content>`. Pass `content` as one argument (single quotes, `'` written as `'\''`; real newlines are fine); omit `content=` for empty content. Never pass `overwrite`, never write vault files directly. The CLI creates missing folders itself. Run each call with a timeout (5 s is plenty, a call takes well under 1 s; kill with SIGKILL, and use the language's own timeout, macOS has no `timeout` command). The CLI sometimes hangs (about 1 call in 60-100) right after it has created the note, so a timeout is not a failure: kill the call, go on with the next note, and after the loop rerun step 2. `plan.mjs` returns only what is still missing, so repeat steps 2 and 5 until `notes` is empty (at most 3 rounds). A non-timeout error stops the run: report what was created so far. Never run a loop without a timeout, in the background or not.
6. **Report.** Three blocks:
   - `Created (N)`: paths, week paths collapsed into ranges (`q1/w1..w13`);
   - `Skipped, already exist (N)`: same collapsing; existing notes are never touched;
   - `Warnings`: all `warnings` of the entries, repeated ones folded into one line (e.g. a missing template for all weeks).

## Rules

- Existing notes are never read for changes, edited or overwritten; a repeated run adds only what is missing.
- The unit of a request is a whole year; for a quarter or a single week, run the year again, it adds only the missing notes.
- Do not invent template content: a missing template means an empty note and a warning telling the user to add the template.
