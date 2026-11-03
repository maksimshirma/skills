# <Feature name>

<!--
Spec of a feature or a tech-debt item. Limit: ≤150 lines and ≤8000 characters, comments excluded.
Keep it short: the spec answers "what and why"; details go to slices.
All template comments are removed before spec-check.
Do not rename or reorder the `## ...` headings: the check script compares them with this template.
-->

## Type

<!--
One word: `feature` or `tech-debt`.
- feature: a new capability for a user or the system;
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
Feature: 1–5 scenarios "who -> does what -> sees/gets what". Numbered steps, no UI minutiae.
Tech-debt: "now -> after" pairs for every affected place.
Describe behaviour, not code. Transport, contracts, storage etc. go to slices.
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
Must be empty before slicing: questions are closed via grilling,
answers move to "Decisions". While this section is not empty, spec-check FAILs.
-->

## Acceptance criteria

<!--
Verifiable statements that unambiguously show the feature is done. Format: `- [ ] <statement>`.
Bad: "convenient UI". Good: "after sign-in the user lands on the original URL".
Tech-debt: "old module X removed", "all calls go through Y", "tests are green".
-->

## Slices

<!--
Filled by spec-slice after slicing; empty until then.
Format: `- [001-<aspect>](slices/001-<aspect>.md) — <one line: what it covers>`.
-->
