// Tests for check.mjs: cases gate, criteria numbering. Run: node --test scripts/*.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { check, parseCases, sliceCriteria } from "./check.mjs";

const SLICE = (criteria) => `# 001 Demo

## Acceptance criteria

${criteria.join("\n")}

## Tasks
`;

const CASE = (id, over = {}) => {
  const c = { covers: "AC1", level: "unit", given: "an empty log", steps: ["Call add."], expected: "it is appended", ...over };
  return `### ${id} ${over.title ?? "title"}
- covers: ${c.covers}
- level: ${c.level}
- given: ${c.given}
- steps:
${c.steps.map((s, i) => `  ${i + 1}. ${s}`).join("\n")}
- expected: ${c.expected}
`;
};

function feature({ criteria = ["- [ ] AC1: first", "- [ ] AC2: second"], cases, name = "001-demo.md" }) {
  const root = mkdtempSync(join(tmpdir(), "feat-"));
  const dir = join(root, "demo");
  mkdirSync(join(dir, "slices"), { recursive: true });
  mkdirSync(join(dir, "cases"), { recursive: true });
  writeFileSync(join(dir, "slices", name), SLICE(criteria));
  writeFileSync(join(dir, "cases", name), cases);
  return join(dir, "cases", name);
}

const errorsOf = (file) => check(file).errors;

test("a valid cases file passes and reports the count per level", () => {
  const file = feature({ cases: `# 001 Demo cases\n\n${CASE("TC-001-1")}\n${CASE("TC-001-2", { covers: "AC2", level: "e2e", steps: ["Open it.", "Click it."] })}` });
  const r = check(file);
  assert.deepEqual(r.errors, []);
  assert.equal(r.kind, "cases");
  assert.deepEqual(r.info, ["cases: 2; unit: 1, integration: 0, e2e: 1"]);
});

test("cases have no line or char limit", () => {
  const many = Array.from({ length: 300 }, (_, i) => CASE(`TC-001-${i + 1}`, { covers: i % 2 ? "AC1" : "AC2", steps: ["x".repeat(200)] })).join("\n");
  assert.deepEqual(errorsOf(feature({ cases: many })), []);
});

test("a criterion without a case fails", () => {
  const errors = errorsOf(feature({ cases: CASE("TC-001-1") }));
  assert.deepEqual(errors, ["criterion AC2 has no test case"]);
});

test("a covers reference to a missing criterion fails", () => {
  const errors = errorsOf(feature({ cases: CASE("TC-001-1", { covers: "AC1, AC2" }) + "\n" + CASE("TC-001-2", { covers: "AC9" }) }));
  assert.ok(errors.some((e) => e.includes("covers AC9, but the slice has no such criterion")));
});

test("keys must be present, in order and valid", () => {
  const swapped = `### TC-001-1 t
- level: unit
- covers: AC1
- given: g
- steps:
  1. s
- expected: e
`;
  assert.ok(errorsOf(feature({ cases: swapped })).some((e) => e.includes("keys must be covers, level, given, steps, expected")));
  assert.ok(errorsOf(feature({ cases: CASE("TC-001-1", { level: "smoke" }) })).some((e) => e.includes("level must be")));
  assert.ok(errorsOf(feature({ cases: CASE("TC-001-1", { given: "" }) })).some((e) => e.includes('"given" is empty')));
  assert.ok(errorsOf(feature({ cases: CASE("TC-001-1", { covers: "first" }) })).some((e) => e.includes("is not AC<n>")));
});

test("steps must be numbered in order and present", () => {
  const bad = CASE("TC-001-1").replace("  1. Call add.", "  2. Call add.");
  assert.ok(errorsOf(feature({ cases: bad })).some((e) => e.includes("steps must be numbered")));
  const none = CASE("TC-001-1").replace("  1. Call add.\n", "");
  assert.ok(errorsOf(feature({ cases: none })).some((e) => e.includes("no numbered steps")));
});

test("ids: number of the file, uniqueness, heading format", () => {
  assert.ok(errorsOf(feature({ cases: CASE("TC-002-1") })).some((e) => e.includes("differs from the file number 001")));
  const dup = CASE("TC-001-1") + "\n" + CASE("TC-001-1", { covers: "AC2" });
  assert.ok(errorsOf(feature({ cases: dup })).some((e) => e.includes("duplicate id")));
  assert.ok(errorsOf(feature({ cases: "### Case one\n- covers: AC1\n" })).some((e) => e.includes('heading must be "### TC-NNN-<k> <title>"')));
});

test("stray text and a missing slice fail", () => {
  assert.ok(errorsOf(feature({ cases: "some prose\n" + CASE("TC-001-1") })).some((e) => e.includes("text before the first case")));
  assert.ok(errorsOf(feature({ cases: CASE("TC-001-1") + "- note: x\n" })).some((e) => e.includes("unexpected line")));
  const file = feature({ cases: CASE("TC-001-1") });
  const orphan = file.replace("001-demo.md", "002-other.md");
  writeFileSync(orphan, CASE("TC-002-1"));
  assert.ok(errorsOf(orphan).some((e) => e.includes("slice slices/002-other.md not found")));
});

test("a slice without numbered criteria has nothing to cover", () => {
  const errors = errorsOf(feature({ criteria: ["- [ ] plain"], cases: CASE("TC-001-1") }));
  assert.ok(errors.some((e) => e.includes("no numbered criteria")));
});

test("sliceCriteria reads numbered criteria only", () => {
  assert.deepEqual(sliceCriteria(SLICE(["- [ ] AC1: a", "- [x] AC2: b"])), [1, 2]);
  assert.deepEqual(sliceCriteria(SLICE(["- [ ] plain"])), []);
});

test("parseCases returns blocks with their values", () => {
  const { cases, problems } = parseCases(CASE("TC-001-1"));
  assert.deepEqual(problems, []);
  assert.equal(cases[0].values.covers, "AC1");
  assert.equal(cases[0].steps.length, 1);
});

function fullSlice(criteria) {
  const root = mkdtempSync(join(tmpdir(), "slice-"));
  const dir = join(root, "demo");
  mkdirSync(join(dir, "slices"), { recursive: true });
  writeFileSync(join(dir, "spec.md"), "# Demo\n");
  const file = join(dir, "slices", "001-demo.md");
  writeFileSync(file, `# 001 Demo

## Source

- [Scope](../spec.md#scope)

## Aspect boundary

Covers the demo.

## Summary

It works.

## Details/contract

Something.

## Decisions

- **Decision** — why.

## Open questions

## Acceptance criteria

${criteria.join("\n")}

## Tasks
`);
  return file;
}

test("slice criteria: numbered in order or not numbered at all", () => {
  assert.deepEqual(errorsOf(fullSlice(["- [ ] AC1: a", "- [ ] AC2: b"])), []);
  assert.deepEqual(errorsOf(fullSlice(["- [ ] plain a", "- [ ] plain b"])), []);
  assert.ok(errorsOf(fullSlice(["- [ ] AC1: a", "- [ ] plain"])).some((e) => e.includes("numbered AC<n> only in part")));
  assert.ok(errorsOf(fullSlice(["- [ ] AC1: a", "- [ ] AC3: b"])).some((e) => e.includes("numbered AC1..AC2 in order")));
});

// ---- tasks.json and cases ---------------------------------------------------

function withTasks({ criteria = ["- [ ] AC1: a", "- [ ] AC2: b"], cases, tasks }) {
  const slice = fullSlice(criteria);
  const dir = join(slice, "..", "..");
  if (cases !== undefined) {
    mkdirSync(join(dir, "cases"), { recursive: true });
    writeFileSync(join(dir, "cases", "001-demo.md"), cases);
  }
  const base = { id: "T1", title: "t", slice: "001-demo.md", goal: "g", criteria: ["c"], status: "todo", dependsOn: [] };
  writeFileSync(join(dir, "tasks.json"), JSON.stringify({ tasks: tasks.map((t, i) => ({ ...base, id: `T${i + 1}`, ...t })) }));
  return join(dir, "tasks.json");
}

const BOTH = CASE("TC-001-1") + "\n" + CASE("TC-001-2", { covers: "AC2" });

test("tasks with cases: complete coverage passes", () => {
  const file = withTasks({ cases: BOTH, tasks: [{ cases: ["TC-001-1"] }, { cases: ["TC-001-2"] }] });
  assert.deepEqual(errorsOf(file), []);
});

test("a case that belongs to no task fails", () => {
  const file = withTasks({ cases: BOTH, tasks: [{ cases: ["TC-001-1"] }] });
  assert.deepEqual(errorsOf(file), ["case TC-001-2 belongs to no task"]);
});

test("a task naming a missing case fails", () => {
  const file = withTasks({ cases: BOTH, tasks: [{ cases: ["TC-001-1", "TC-001-2", "TC-001-9"] }] });
  assert.deepEqual(errorsOf(file), ["T1: case TC-001-9 does not exist"]);
});

test("numbered criteria without a cases file fail at the tasks gate", () => {
  const file = withTasks({ tasks: [{}] });
  assert.ok(errorsOf(file).some((e) => e.includes("numbered criteria but cases/001-demo.md does not exist")));
});

test("cases must be a list of case ids", () => {
  const file = withTasks({ cases: BOTH, tasks: [{ cases: "TC-001-1" }] });
  assert.ok(errorsOf(file).some((e) => e.includes('"cases" must be an array of case ids')));
});

test("features without cases pass unchanged", () => {
  const file = withTasks({ criteria: ["- [ ] plain a"], tasks: [{}, {}] });
  assert.deepEqual(errorsOf(file), []);
});

// ---- stale.txt --------------------------------------------------------------

test("a non-empty stale.txt fails every check of the feature", () => {
  const casesFile = feature({ cases: BOTH });
  const dir = join(casesFile, "..", "..");
  assert.deepEqual(errorsOf(casesFile), []);
  writeFileSync(join(dir, "stale.txt"), "slices/001-demo.md\ncases/001-demo.md\n");
  for (const f of [casesFile, join(dir, "slices", "001-demo.md"), join(dir, "stale.txt")]) {
    assert.ok(errorsOf(f).some((e) => e.startsWith("stale.txt is not empty (2)")), f);
  }
});

test("an empty or absent stale.txt passes", () => {
  const casesFile = feature({ cases: BOTH });
  const dir = join(casesFile, "..", "..");
  assert.deepEqual(errorsOf(join(dir, "stale.txt")), ["file not found"]);
  writeFileSync(join(dir, "stale.txt"), "\n  \n");
  assert.deepEqual(errorsOf(join(dir, "stale.txt")), []);
  assert.deepEqual(errorsOf(casesFile), []);
});

// ---- task statuses ----------------------------------------------------------

test("task statuses: the new cycle is accepted, the old ones are rejected", () => {
  for (const status of ["todo", "tests", "test_review", "code", "code_review", "done", "blocked"]) {
    assert.deepEqual(errorsOf(withTasks({ criteria: ["- [ ] plain"], tasks: [{ status }] })), [], status);
  }
  for (const status of ["in_progress", "review"]) {
    assert.ok(errorsOf(withTasks({ criteria: ["- [ ] plain"], tasks: [{ status }] })).some((e) => e.includes(`status "${status}" is not one of`)), status);
  }
});

test("a started task needs its dependencies done", () => {
  const file = withTasks({ criteria: ["- [ ] plain"], tasks: [{ status: "done" }, { status: "code", dependsOn: ["T1"] }, { status: "tests", dependsOn: ["T2"] }] });
  assert.deepEqual(errorsOf(file), ["T3: status tests, but dependency T2 is not done"]);
});
