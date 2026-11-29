# 005 Placeholders

## Source

- [Scope](../spec.md#scope)
- [Decisions](../spec.md#decisions)
- [Acceptance criteria](../spec.md#acceptance-criteria)

## Aspect boundary

Which placeholders the skill replaces in a template's text and with what. Finding the template is 001; the list of notes and their kinds is 002.

## Summary

The user puts placeholders into their own templates; the planner script replaces them with the values of the note being created. All other text is copied unchanged. A placeholder that has no value for the note kind is left in place and reported.

## Details/contract

| Placeholder | Value | Available in |
|---|---|---|
| `{{year}}` | `2027` | year, quarter, week |
| `{{quarter}}` | `q1` | quarter, week |
| `{{week}}` | `w1` | week |
| `{{quarters}}` | `  - "[[q1]]"` ... `  - "[[q4]]"`, four lines | year |

- `{{quarters}}` goes below `quarters:` written on its own line in the template.
- Example: `week-plan-{{year}}-{{quarter}}-{{week}}` in `q1/w3.md` becomes `week-plan-2027-q1-w3`.
- Warning for an unavailable placeholder: `placeholder {{week}} not replaced in <path>`.

## Decisions

- **`{{quarters}}` expands to the four YAML list lines; the template holds `quarters:` on its own line above it** — same output as the current `Planning/2027/plan.md`; a one-line comma form rejected.
- **A placeholder with no value for the note kind stays in the text and gives a warning** — no invented value; silent leaving rejected.

## Open questions

## Acceptance criteria

- [ ] The four placeholders are replaced in every created note where they are available.
- [ ] Text outside placeholders is unchanged.
- [ ] An unavailable placeholder stays in the note and is reported as a warning.

## Tasks

- T3 — Planner script: placeholder substitution
