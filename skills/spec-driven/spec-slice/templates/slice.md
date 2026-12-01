# <NNN> <Aspect>

<!--
A slice is a short digest of one important aspect of spec.md (transport, contract, storage, UI flow...).
File: `docs/<feature>/slices/NNN-<aspect>.md`, where NNN is a three-digit number (001, 002...) and the aspect is kebab-case.
Limit: ≤60 lines and ≤3000 characters, comments excluded.
A slice adds no requirements beyond spec.md; it refines them to the level tasks can be cut from.
All template comments are removed before spec-check. Do not rename or reorder the `## ...` headings.
-->

## Source

<!--
Links to the spec.md sections this slice grew from.
Format: `- [<section>](../spec.md#<anchor>)`. At least one link.
-->

## Aspect boundary

<!--
1–3 sentences: what the slice covers and where it ends. If it overlaps a neighbouring slice, name it and say who owns what.
-->

## Summary

<!--
2–5 sentences: how the aspect works. The core idea a task implementer must understand.
-->

## Details/contract

<!--
Specifics a task cannot be done without: message formats, signatures, fields, error codes, states, step order.
A table or a short code block is fine. No implementation: only what was agreed.
-->

## Decisions

<!--
Only decisions explicitly confirmed by the user. The agent never adds anything here on its own.
Format: `- **<decision>** — <why; which alternative was rejected>.`
Feature-wide decisions live in spec.md; only aspect-specific ones go here.
-->

## Open questions

<!--
Format: `- <question>?`. Must be empty before cutting tasks, otherwise spec-check FAILs.
Questions are closed via grilling, answers move to "Decisions".
-->

## Acceptance criteria

<!--
Verifiable statements for this aspect. Format: `- [ ] AC<n>: <statement>`, numbered AC1, AC2... within the slice.
They derive from spec.md criteria and refine them. Test cases point at these numbers (`covers: AC<n>`).
-->

## Tasks

<!--
Filled by spec-tasks after cutting tasks; empty until then.
Format: `- T<N> — <title>` (id from docs/<feature>/tasks.json).
-->
