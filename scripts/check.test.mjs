// Tests for check.mjs: spec criteria, Gherkin gate, tasks gate. Run: node --test scripts/*.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { check, parseFeature, specCriteria } from "./check.mjs";

const SPEC = (criteria) => `# Demo

## Type

feature

## Purpose

It hurts.

## Scope

**In scope:**
- x

**Out of scope:**
- y

## How it works

1. The user does x and sees y.

## Decisions

- **Decision** — why.

## Open questions

## Acceptance criteria

${criteria.join("\n")}
`;

const SCENARIO = (n, over = {}) => {
  const o = { tags: ["api", "ac1"], title: `t${n}`, ...over };
  return `  @${[...o.tags, `s${n}`].join(" @")}
  Scenario: ${o.title}
    Given ${o.given ?? "an empty list"}
    When ${o.when ?? "the client adds an item"}
    Then ${o.then ?? "the list holds it"}`;
};

const FEATURE = (scenarios) => `Feature: Demo

${scenarios.join("\n\n")}
`;

function feature({ criteria = ["- [ ] AC1: first", "- [ ] AC2: second"], scenarios, name = "demo" }) {
  const root = mkdtempSync(join(tmpdir(), "feat-"));
  const dir = join(root, name);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "spec.md"), SPEC(criteria));
  writeFileSync(join(dir, "acceptance.feature"), FEATURE(scenarios));
  return join(dir, "acceptance.feature");
}

const errorsOf = (file) => check(file).errors;

// ---- spec ---------------------------------------------------------------------

test("spec criteria: numbered in order or not numbered at all", () => {
  const root = mkdtempSync(join(tmpdir(), "spec-"));
  const dir = join(root, "demo");
  mkdirSync(dir, { recursive: true });
  const file = join(dir, "spec.md");
  writeFileSync(file, SPEC(["- [ ] AC1: a", "- [ ] AC2: b"]));
  assert.deepEqual(errorsOf(file), []);
  writeFileSync(file, SPEC(["- [ ] plain a", "- [ ] plain b"]));
  assert.deepEqual(errorsOf(file), []);
  writeFileSync(file, SPEC(["- [ ] AC1: a", "- [ ] plain"]));
  assert.ok(errorsOf(file).some((e) => e.includes("numbered AC<n> only in part")));
  writeFileSync(file, SPEC(["- [ ] AC1: a", "- [ ] AC3: b"]));
  assert.ok(errorsOf(file).some((e) => e.includes("numbered AC1..AC2 in order")));
});

test("specCriteria reads numbered criteria only", () => {
  assert.deepEqual(specCriteria(SPEC(["- [ ] AC1: a", "- [x] AC2: b"])), [1, 2]);
  assert.deepEqual(specCriteria(SPEC(["- [ ] plain"])), []);
});

// ---- acceptance.feature --------------------------------------------------------

test("a valid feature file passes and reports the count per entry point", () => {
  const file = feature({ scenarios: [SCENARIO(1), SCENARIO(2, { tags: ["ui", "ac2"] })] });
  const r = check(file);
  assert.deepEqual(r.errors, []);
  assert.equal(r.kind, "feature");
  assert.deepEqual(r.info, ["scenarios: 2; api: 1, ui: 1"]);
});

test("a criterion without a scenario fails", () => {
  const errors = errorsOf(feature({ scenarios: [SCENARIO(1)] }));
  assert.deepEqual(errors, ["criterion AC2 has no scenario"]);
});

test("tag problems: missing id, out of order, unknown criterion, no entry", () => {
  const noId = SCENARIO(1).replace(" @s1", "");
  assert.ok(errorsOf(feature({ scenarios: [noId] })).some((e) => e.includes("no @s<N> id tag")));
  assert.ok(errorsOf(feature({ scenarios: [SCENARIO(2, { tags: ["api", "ac1", "ac2"] })] })).some((e) => e.includes("out of order (expected @s1)")));
  assert.ok(errorsOf(feature({ scenarios: [SCENARIO(1, { tags: ["api", "ac9"] })] })).some((e) => e.includes("covers AC9, but the spec has no such criterion")));
  assert.ok(errorsOf(feature({ scenarios: [SCENARIO(1, { tags: ["ac1"] })] })).some((e) => e.includes("no entry-point tag")));
});

test("steps: missing Then fails, background is fine", () => {
  const noThen = SCENARIO(1).replace("\n    Then the list holds it", "");
  assert.ok(errorsOf(feature({ scenarios: [noThen] })).some((e) => e.includes("no Then step")));
  const withBackground = `Feature: Demo

  Background:
    Given a running app

${SCENARIO(1, { tags: ["api", "ac1", "ac2"] })}
`;
  const file = feature({ scenarios: [SCENARIO(1)] });
  writeFileSync(file, withBackground);
  assert.deepEqual(errorsOf(file), []);
});

test("stray lines and dangling tags fail", () => {
  assert.ok(errorsOf(feature({ scenarios: ["  some prose"] })).some((e) => e.includes("unexpected line")));
  const file = feature({ scenarios: [SCENARIO(1)] });
  writeFileSync(file, `Feature: Demo\n\n${SCENARIO(1)}\n\n  @api @ac2\n`);
  assert.ok(errorsOf(file).some((e) => e.includes("tags at the end of the file are not attached")));
});

test("parseFeature returns scenarios with tags and steps", () => {
  const { feature: name, scenarios, problems } = parseFeature(FEATURE([SCENARIO(1), SCENARIO(2, { tags: ["ui", "ac2"] })]));
  assert.deepEqual(problems, []);
  assert.equal(name, "Demo");
  assert.equal(scenarios.length, 2);
  assert.deepEqual(scenarios[0].tags, ["api", "ac1", "s1"]);
  assert.equal(scenarios[0].steps.length, 3);
});

// ---- tasks.json -----------------------------------------------------------------

function withTasks({ criteria = ["- [ ] AC1: a", "- [ ] AC2: b"], scenarios, tasks, featureFile = true }) {
  const root = mkdtempSync(join(tmpdir(), "feat-"));
  const dir = join(root, "demo");
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "spec.md"), SPEC(criteria));
  if (featureFile) {
    writeFileSync(join(dir, "acceptance.feature"), FEATURE(scenarios ?? [SCENARIO(1), SCENARIO(2, { tags: ["ui", "ac2"] })]));
  }
  const base = { title: "t", goal: "g", criteria: ["c"], status: "todo", dependsOn: [] };
  writeFileSync(join(dir, "tasks.json"), JSON.stringify({ tasks: tasks.map((t, i) => ({ ...base, id: `T${i + 1}`, ...t })) }));
  return join(dir, "tasks.json");
}

const CHAIN = [
  { kind: "acceptance", title: "Acceptance tests", goal: "Translate scenarios into tests, run red" },
  { dependsOn: ["T1"], scenarios: ["s1"] },
  { dependsOn: ["T2"], scenarios: ["s2"] },
];

test("a valid task chain passes: one acceptance task, transitive dependence, coverage", () => {
  assert.deepEqual(errorsOf(withTasks({ tasks: CHAIN })), []);
});

test("the acceptance task must be exactly one, first and without dependencies", () => {
  const errors = errorsOf(withTasks({ tasks: [{ dependsOn: ["T2"], kind: "acceptance" }, { dependsOn: ["T1"] }, { dependsOn: ["T2"] }] }));
  assert.ok(errors.includes("T1: the acceptance task must not depend on other tasks"));
  assert.ok(errorsOf(withTasks({ tasks: [{ kind: "acceptance" }, { kind: "acceptance", dependsOn: ["T1"] }, { dependsOn: ["T2"] }] })).some((e) => e.includes('exactly one task with kind "acceptance" is required, found 2')));
  assert.ok(errorsOf(withTasks({ tasks: [{}, {}] })).some((e) => e.includes('exactly one task with kind "acceptance" is required, found 0')));
});

test("a task not depending on the acceptance task fails", () => {
  const errors = errorsOf(withTasks({ tasks: [{ kind: "acceptance" }, { dependsOn: ["T1"], scenarios: ["s1"] }, { scenarios: ["s2"] }] }));
  assert.deepEqual(errors, ["T3: does not depend on the acceptance task T1"]);
});

test("scenario references: missing, uncovered, on the acceptance task", () => {
  assert.ok(errorsOf(withTasks({ tasks: [{ kind: "acceptance" }, { dependsOn: ["T1"], scenarios: ["s9"] }, { dependsOn: ["T2"], scenarios: ["s2"] }] })).some((e) => e === "T2: scenario s9 does not exist"));
  assert.ok(errorsOf(withTasks({ tasks: [{ kind: "acceptance", scenarios: ["s1"] }, { dependsOn: ["T1"] }, { dependsOn: ["T2"], scenarios: ["s2"] }] })).some((e) => e === 'T1: the acceptance task carries no "scenarios"'));
  assert.deepEqual(errorsOf(withTasks({ tasks: [{ kind: "acceptance" }, { dependsOn: ["T1"] }, { dependsOn: ["T2"] }] })), [
    "scenario s1 belongs to no task",
    "scenario s2 belongs to no task",
  ]);
});

test("without a feature file: no acceptance kind, no scenarios, plain tasks pass", () => {
  assert.deepEqual(errorsOf(withTasks({ criteria: ["- [ ] plain"], featureFile: false, tasks: [{}, {}] })), []);
  assert.ok(errorsOf(withTasks({ criteria: ["- [ ] plain"], featureFile: false, tasks: [{ kind: "acceptance" }, {}] })).some((e) => e.includes("acceptance.feature does not exist")));
  assert.ok(errorsOf(withTasks({ criteria: ["- [ ] plain"], featureFile: false, tasks: [{ scenarios: ["s1"] }, {}] })).some((e) => e.includes("acceptance.feature does not exist")));
});

test("fields: unknown field, bad scenarios, bad status", () => {
  assert.ok(errorsOf(withTasks({ tasks: [{ kind: "acceptance" }, { dependsOn: ["T1"], slice: "001-demo.md" }, { dependsOn: ["T2"], scenarios: ["s2"] }] })).some((e) => e.includes('unknown field "slice"')));
  assert.ok(errorsOf(withTasks({ tasks: [{ kind: "acceptance" }, { dependsOn: ["T1"], scenarios: "s1" }, { dependsOn: ["T2"], scenarios: ["s2"] }] })).some((e) => e.includes('"scenarios" must be an array of scenario ids')));
  assert.ok(errorsOf(withTasks({ criteria: ["- [ ] plain"], featureFile: false, tasks: [{ status: "code" }] })).some((e) => e.includes('status "code" is not one of')));
});

test("task statuses: the new cycle is accepted, the old ones are rejected", () => {
  for (const status of ["todo", "implement", "review", "done", "blocked"]) {
    assert.deepEqual(errorsOf(withTasks({ criteria: ["- [ ] plain"], featureFile: false, tasks: [{ status }] })), [], status);
  }
  for (const status of ["in_progress", "tests", "test_review", "code", "code_review", "acceptance"]) {
    assert.ok(errorsOf(withTasks({ criteria: ["- [ ] plain"], featureFile: false, tasks: [{ status }] })).some((e) => e.includes(`status "${status}" is not one of`)), status);
  }
});

test("a started task needs its dependencies done", () => {
  const file = withTasks({ criteria: ["- [ ] plain"], featureFile: false, tasks: [{ status: "done" }, { status: "review", dependsOn: ["T1"] }, { status: "implement", dependsOn: ["T2"] }] });
  assert.deepEqual(errorsOf(file), ["T3: status implement, but dependency T2 is not done"]);
});

// ---- acceptance-tests.txt ----------------------------------------------------

function withAcceptanceTests(list) {
  const root = mkdtempSync(join(tmpdir(), "feat-"));
  const dir = join(root, "demo");
  mkdirSync(dir, { recursive: true });
  const listFile = join(dir, "acceptance-tests.txt");
  writeFileSync(listFile, list.join("\n") + "\n");
  return { listFile, root };
}

test("an acceptance-tests list of existing files passes", () => {
  const { listFile, root } = withAcceptanceTests(["tests/a.test.ts", "tests/b.test.ts"]);
  for (const p of ["tests/a.test.ts", "tests/b.test.ts"]) {
    mkdirSync(join(root, dirname(p)), { recursive: true });
    writeFileSync(join(root, p), "x");
  }
  const wd = process.cwd();
  process.chdir(root);
  try {
    const r = check(listFile);
    assert.deepEqual(r.errors, []);
    assert.equal(r.kind, "acceptance-tests");
    assert.deepEqual(r.info, ["acceptance test files: 2"]);
  } finally {
    process.chdir(wd);
  }
});

test("missing, duplicate and empty-listed files fail", () => {
  const { listFile, root } = withAcceptanceTests(["tests/a.test.ts", "tests/a.test.ts"]);
  mkdirSync(join(root, "tests"), { recursive: true });
  writeFileSync(join(root, "tests/a.test.ts"), "x");
  const wd = process.cwd();
  process.chdir(root);
  try {
    assert.deepEqual(check(listFile).errors, ["duplicate path: tests/a.test.ts"]);
    writeFileSync(listFile, "tests/missing.test.ts\n");
    assert.deepEqual(check(listFile).errors, ["file not found (from the project root): tests/missing.test.ts"]);
    writeFileSync(listFile, "\n");
    assert.deepEqual(check(listFile).errors, ["no acceptance test files listed"]);
  } finally {
    process.chdir(wd);
  }
});

// ---- stale.txt --------------------------------------------------------------

test("a non-empty stale.txt fails every check of the feature", () => {
  const featureFile = feature({ scenarios: [SCENARIO(1), SCENARIO(2, { tags: ["ui", "ac2"] })] });
  const dir = dirname(featureFile);
  writeFileSync(join(dir, "stale.txt"), "spec.md\nacceptance.feature\n");
  for (const f of [featureFile, join(dir, "spec.md"), join(dir, "stale.txt")]) {
    assert.ok(errorsOf(f).some((e) => e.startsWith("stale.txt is not empty (2)")), f);
  }
});

test("an empty or absent stale.txt passes", () => {
  const featureFile = feature({ scenarios: [SCENARIO(1), SCENARIO(2, { tags: ["ui", "ac2"] })] });
  const dir = dirname(featureFile);
  assert.deepEqual(errorsOf(join(dir, "stale.txt")), ["file not found"]);
  writeFileSync(join(dir, "stale.txt"), "\n  \n");
  assert.deepEqual(errorsOf(join(dir, "stale.txt")), []);
  assert.deepEqual(errorsOf(featureFile), []);
});
