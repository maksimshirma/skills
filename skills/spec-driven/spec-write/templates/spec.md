# <Feature name>

<!--
Spec of one vertical feature or a tech-debt item. Limit: ≤150 lines and ≤8000 characters, comments excluded.
A vertical feature is ONE user-visible behaviour that flows through all layers of the application
(entry point -> logic -> storage) and can be observed in the running app. Not a layer, not an aspect.
Several behaviours mean several features — say so in "Open questions" and split.
Keep it short: the spec answers "what and why"; the exact behaviour is formalized in acceptance.feature by spec-cases.
All template comments are removed before spec-check.
Do not rename or reorder the `## ...` headings: the check script compares them with this template.
-->

## Type

<!--
One word: `feature` or `tech-debt`.
- feature: one new vertical behaviour for a user or the system;
- tech-debt: a change to internals without a new capability (refactoring, library replacement, architecture fix).
-->

## Purpose

<!--
2–6 sentences. What problem or need exists now and what changes once this is done.
Feature: who benefits and in what situation.
Tech-debt: what hurts now (bugs, development speed, risks) and what gets better.
No solutions or implementation details: motivation and outcome only.
-->

## Scope

<!--
Two lists. Explicitly state what is NOT done: this protects against scope creep.

**In scope:**
- ...

**Out of scope:**
- ...
-->

## How it works

<!--
Feature: the vertical flow as 1–5 scenarios "who -> does what -> sees/gets what", numbered steps,
from the user-facing entry point to the observable result. No UI minutiae, no code, no storage schemas.
Values the acceptance will reference (example entities, their names and counts, visible sections) are
decided here or in "Decisions" — not left for the scenarios to invent.
Tech-debt: "now -> after" pairs for every affected place.
-->

## Decisions

<!--
Only decisions explicitly confirmed by the user. The agent never adds anything here on its own.
Format: `- **<decision>** — <why; which alternative was rejected>.`
If there is no decision yet, the question goes to "Open questions".
-->

## Open questions

<!--
Everything not decided yet. Format: `- <question>?` (options allowed).
Must be empty before spec-cases: questions are closed via grilling,
answers move to "Decisions". While this section is not empty, spec-check FAILs.
-->

## Acceptance criteria

<!--
Verifiable statements that unambiguously show the feature is done, numbered for the scenarios to reference.
Format: `- [ ] AC<n>: <statement>` (AC1, AC2...). Actor + observable result.
Bad: "convenient UI". Good: "AC1: after sign-in the user lands on the original URL".
Tech-debt: "old module X removed", "all calls go through Y", "tests are green".
-->
