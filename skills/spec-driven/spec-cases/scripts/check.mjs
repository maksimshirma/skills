#!/usr/bin/env node
// Mechanical checks for docs/<feature>/{spec.md, slices/NNN-*.md, cases/NNN-*.md, tasks.json}.
// Usage: node check.mjs <file> [<file>...]
// Exit 0 = all PASS, 1 = at least one FAIL, 2 = usage error.

import { readFileSync, existsSync, readdirSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const SLICE_NAME = /^(\d{3})-([a-z0-9]+(-[a-z0-9]+)*)\.md$/;
const COMMENT = /<!--[\s\S]*?-->/g;
const MARKERS = /\b(TBD|TODO|FIXME)\b|\?\?\?/;
const EMPTY_VALUES = new Set(["", "—", "-", "none", "none."]);

// Section lists mirror the templates spec-write/templates/spec.md and
// spec-slice/templates/slice.md; scripts/scripts.test.mjs keeps them equal.
// They are embedded so every copy of this script works inside any skill folder.
const KINDS = {
  spec: {
    sections: ["Type", "Purpose", "Scope", "How it works", "Decisions", "Open questions", "Acceptance criteria", "Slices"],
    maxLines: 150,
    maxChars: 8000,
    mayBeEmpty: new Set(["Slices"]),
  },
  slice: {
    sections: ["Source", "Aspect boundary", "Summary", "Details/contract", "Decisions", "Open questions", "Acceptance criteria", "Tasks"],
    maxLines: 60,
    maxChars: 3000,
    mayBeEmpty: new Set(["Tasks"]),
  },
};
const MUST_BE_EMPTY = "Open questions";
// Task cycle: todo -> tests -> test_review -> code -> code_review -> done; blocked from any status;
// a return to todo from any status is allowed (the script does not check transitions).
const STATUSES = new Set(["todo", "tests", "test_review", "code", "code_review", "done", "blocked"]);
const STARTED = ["tests", "test_review", "code", "code_review", "done"];
const TASK_FIELDS = ["id", "title", "slice", "goal", "criteria", "status", "dependsOn"];
const OPTIONAL_TASK_FIELDS = ["cases"];
const CASE_ID = /^TC-(\d{3})-\d+$/;

function kindOf(file) {
  const name = basename(file);
  if (name === "spec.md") return "spec";
  if (name === "tasks.json") return "tasks";
  if (name === "stale.txt") return "stale";
  if (basename(dirname(file)) === "slices" && name.endsWith(".md")) return "slice";
  if (basename(dirname(file)) === "cases" && name.endsWith(".md")) return "cases";
  return null;
}

function featureDir(file, kind) {
  return kind === "slice" || kind === "cases" ? dirname(dirname(file)) : dirname(file);
}

// docs/<feature>/stale.txt lists artifacts that still need a re-check after a return to an earlier stage,
// one per line. While it is not empty every check of the feature FAILs.
export function staleEntries(feature) {
  const file = join(feature, "stale.txt");
  if (!existsSync(file)) return [];
  return readFileSync(file, "utf8").split("\n").map((l) => l.trim()).filter(Boolean);
}

function checkStale(feature, errors) {
  const entries = staleEntries(feature);
  if (entries.length) {
    errors.push(`stale.txt is not empty (${entries.length}): re-check ${entries.join(", ")}, then remove the line`);
  }
}

// Numbers of the criteria `- [ ] AC<n>: ...` of a slice text (comments stripped by the caller or not needed).
function criteriaLines(sliceText) {
  const doc = parseSections(sliceText.replace(COMMENT, ""));
  const body = doc.sections.find((x) => x.name === "Acceptance criteria")?.body ?? "";
  return body.split("\n").filter((l) => /^\s*- \[[ xX]\]/.test(l));
}

export function sliceCriteria(sliceText) {
  const numbers = [];
  for (const l of criteriaLines(sliceText)) {
    const m = l.match(/^\s*- \[[ xX]\] AC(\d+):/);
    if (m) numbers.push(Number(m[1]));
  }
  return numbers;
}

// Splits markdown into title + `## ` sections, ignoring headings inside code fences.
function parseSections(text) {
  const lines = text.split("\n");
  const sections = [];
  let title = null;
  let current = null;
  let fenced = false;
  for (const line of lines) {
    if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
    if (!fenced && /^# /.test(line) && title === null && !current) {
      title = line.slice(2).trim();
      continue;
    }
    if (!fenced && /^## /.test(line)) {
      current = { name: line.slice(3).trim(), body: [] };
      sections.push(current);
      continue;
    }
    if (current) current.body.push(line);
  }
  return {
    title,
    sections: sections.map((s) => ({ name: s.name, body: s.body.join("\n").trim() })),
  };
}

function isEmpty(body) {
  return EMPTY_VALUES.has(body.trim().toLowerCase());
}

function checkMarkdown(file, kind, errors, info) {
  const cfg = KINDS[kind];
  const raw = readFileSync(file, "utf8");

  const feature = basename(featureDir(file, kind));
  if (!KEBAB.test(feature)) errors.push(`feature folder "${feature}" is not kebab-case`);

  if (kind === "slice") {
    const m = basename(file).match(SLICE_NAME);
    if (!m) {
      errors.push(`slice name "${basename(file)}" does not match NNN-kebab-case.md`);
    } else {
      const twins = readdirSync(dirname(file)).filter(
        (f) => f !== basename(file) && f.startsWith(`${m[1]}-`),
      );
      if (twins.length) errors.push(`number ${m[1]} already taken: ${twins.join(", ")}`);
    }
  }

  const comments = raw.match(COMMENT) ?? [];
  if (comments.length) errors.push(`template comments left: ${comments.length}`);

  const text = raw.replace(COMMENT, "").replace(/\n{3,}/g, "\n\n").trim();
  const lines = text.split("\n").length;
  const chars = [...text].length;
  info.push(`lines: ${lines}/${cfg.maxLines}, chars: ${chars}/${cfg.maxChars}`);
  if (lines > cfg.maxLines) errors.push(`line limit exceeded: ${lines} > ${cfg.maxLines}`);
  if (chars > cfg.maxChars) errors.push(`char limit exceeded: ${chars} > ${cfg.maxChars}`);

  const doc = parseSections(text);
  if (!doc.title) errors.push("no `# ...` title at the top of the file");
  else if (/<[^>]+>/.test(doc.title)) errors.push(`title not filled in: "${doc.title}"`);

  const expected = cfg.sections;
  const actual = doc.sections.map((s) => s.name);
  const missing = expected.filter((n) => !actual.includes(n));
  const extra = actual.filter((n) => !expected.includes(n));
  if (missing.length) errors.push(`missing sections: ${missing.join(", ")}`);
  if (extra.length) errors.push(`unknown sections: ${extra.join(", ")}`);
  const order = actual.filter((n) => expected.includes(n));
  const wantOrder = expected.filter((n) => actual.includes(n));
  if (order.join("|") !== wantOrder.join("|")) {
    errors.push(`section order differs from template: expected ${expected.join(" -> ")}`);
  }
  const dupes = actual.filter((n, i) => actual.indexOf(n) !== i);
  if (dupes.length) errors.push(`duplicate sections: ${[...new Set(dupes)].join(", ")}`);

  for (const s of doc.sections) {
    if (!expected.includes(s.name)) continue;
    if (s.name === MUST_BE_EMPTY) {
      if (!isEmpty(s.body)) {
        const n = s.body.split("\n").filter((l) => /^\s*[-*\d]/.test(l)).length || 1;
        errors.push(`"${MUST_BE_EMPTY}" not empty (${n}): close them via grilling`);
      }
    } else if (isEmpty(s.body) && !cfg.mayBeEmpty.has(s.name)) {
      errors.push(`section "${s.name}" is empty`);
    }
  }

  const marker = text.split("\n").findIndex((l) => MARKERS.test(l));
  if (marker !== -1) errors.push(`unfinished marker (TBD/TODO/FIXME/???) on line ${marker + 1} (comments stripped)`);

  const body = (name) => doc.sections.find((s) => s.name === name)?.body ?? "";
  if (kind === "spec" && actual.includes("Type")) {
    const type = body("Type").replace(/[`*_.]/g, "").trim().toLowerCase();
    if (type !== "feature" && type !== "tech-debt") errors.push(`"Type" must be "feature" or "tech-debt", got: "${type}"`);
  }
  if (kind === "slice") {
    const lines = criteriaLines(text);
    const numbered = sliceCriteria(text);
    if (numbered.length) {
      if (numbered.length !== lines.length) errors.push('acceptance criteria are numbered AC<n> only in part: number all or none');
      else if (numbered.some((n, i) => n !== i + 1)) errors.push(`acceptance criteria must be numbered AC1..AC${numbered.length} in order`);
    }
    if (actual.includes("Source") && !/spec\.md/.test(body("Source"))) {
      errors.push("\"Source\" does not link to ../spec.md");
    }
    if (!existsSync(join(featureDir(file, kind), "spec.md"))) errors.push("feature spec.md not found next to slices/");
  }
}

const CASE_HEAD = /^### (TC-(\d{3})-(\d+)) (\S.*)$/;
const CASE_KEYS = ["covers", "level", "given", "steps", "expected"];
const LEVELS = new Set(["unit", "integration", "e2e"]);

// Parses cases/NNN-*.md into blocks; problems carry line numbers. Cases have no size limits.
export function parseCases(text) {
  const cases = [];
  const problems = [];
  let cur = null;
  text.split("\n").forEach((raw, idx) => {
    const n = idx + 1;
    const line = raw.replace(/\s+$/, "");
    const head = line.match(CASE_HEAD);
    if (head) {
      cur = { id: head[1], number: head[2], line: n, title: head[4], keys: [], steps: [], values: {} };
      cases.push(cur);
      return;
    }
    if (/^#{1,6} /.test(line) && !/^# /.test(line)) {
      problems.push(`line ${n}: heading must be "### TC-NNN-<k> <title>"`);
      cur = null;
      return;
    }
    if (!line.trim()) return;
    if (/^# /.test(line) && !cur) return;
    if (!cur) {
      problems.push(`line ${n}: text before the first case`);
      return;
    }
    const key = line.match(/^- (covers|level|given|expected): ?(.*)$/);
    const steps = line.match(/^- steps:\s*$/);
    const step = line.match(/^ {2}(\d+)\. (\S.*)$/);
    if (key) {
      cur.keys.push(key[1]);
      cur.values[key[1]] = key[2].trim();
    } else if (steps) {
      cur.keys.push("steps");
    } else if (step && cur.keys.at(-1) === "steps") {
      cur.steps.push({ n: Number(step[1]), text: step[2], line: n });
    } else {
      problems.push(`${cur.id}, line ${n}: unexpected line`);
    }
  });
  return { cases, problems };
}

function checkCases(file, errors, info) {
  const raw = readFileSync(file, "utf8");
  const name = basename(file);
  const m = name.match(SLICE_NAME);
  const feature = featureDir(file, "cases");
  if (!KEBAB.test(basename(feature))) errors.push(`feature folder "${basename(feature)}" is not kebab-case`);
  if (!m) errors.push(`cases file name "${name}" does not match NNN-kebab-case.md`);
  const slicePath = join(feature, "slices", name);
  const slice = existsSync(slicePath) ? readFileSync(slicePath, "utf8") : null;
  if (!slice) errors.push(`slice slices/${name} not found next to cases/`);
  const criteria = slice ? sliceCriteria(slice) : [];
  if (slice && !criteria.length) errors.push(`slice ${name} has no numbered criteria AC<n> to cover`);

  const { cases, problems } = parseCases(raw);
  errors.push(...problems);
  if (!cases.length) errors.push("no test cases (### TC-NNN-<k> <title>)");
  const seen = new Set();
  const covered = new Set();
  const perLevel = { unit: 0, integration: 0, e2e: 0 };
  for (const c of cases) {
    const at = c.id;
    if (m && c.number !== m[1]) errors.push(`${at}: number ${c.number} differs from the file number ${m[1]}`);
    if (seen.has(c.id)) errors.push(`${at}: duplicate id`);
    seen.add(c.id);
    if (c.keys.join("|") !== CASE_KEYS.join("|")) {
      errors.push(`${at}: keys must be ${CASE_KEYS.join(", ")} in this order, got: ${c.keys.join(", ") || "none"}`);
      continue;
    }
    if (!c.values.given) errors.push(`${at}: "given" is empty`);
    if (!c.values.expected) errors.push(`${at}: "expected" is empty`);
    if (!LEVELS.has(c.values.level)) errors.push(`${at}: level must be unit, integration or e2e, got "${c.values.level}"`);
    else perLevel[c.values.level]++;
    if (!c.steps.length) errors.push(`${at}: "steps" has no numbered steps`);
    else if (c.steps.some((s, i) => s.n !== i + 1)) errors.push(`${at}: steps must be numbered 1..${c.steps.length} in order`);
    const refs = c.values.covers.split(",").map((x) => x.trim()).filter(Boolean);
    if (!refs.length) errors.push(`${at}: "covers" is empty`);
    for (const r of refs) {
      const n = r.match(/^AC(\d+)$/);
      if (!n) errors.push(`${at}: covers "${r}" is not AC<n>`);
      else if (slice && !criteria.includes(Number(n[1]))) errors.push(`${at}: covers ${r}, but the slice has no such criterion`);
      else covered.add(Number(n[1]));
    }
  }
  for (const n of criteria) if (!covered.has(n)) errors.push(`criterion AC${n} has no test case`);
  info.push(`cases: ${cases.length}; unit: ${perLevel.unit}, integration: ${perLevel.integration}, e2e: ${perLevel.e2e}`);
}

// Cases and tasks: a slice with numbered criteria needs its cases file; every case belongs to a task;
// every case a task names exists. Features without numbered criteria and cases are not touched.
function checkTaskCases(feature, tasks, errors) {
  const used = new Set();
  const casesOf = new Map();
  const slices = [...new Set(tasks.map((t) => t?.slice).filter((x) => typeof x === "string" && SLICE_NAME.test(x)))];
  for (const slice of slices) {
    const slicePath = join(feature, "slices", slice);
    const casesPath = join(feature, "cases", slice);
    const hasCases = existsSync(casesPath);
    const numbered = existsSync(slicePath) && sliceCriteria(readFileSync(slicePath, "utf8")).length > 0;
    if (numbered && !hasCases) errors.push(`slice ${slice} has numbered criteria but cases/${slice} does not exist`);
    if (hasCases) {
      const ids = parseCases(readFileSync(casesPath, "utf8")).cases.map((c) => c.id);
      casesOf.set(slice.slice(0, 3), new Set(ids));
      for (const t of tasks) for (const c of Array.isArray(t?.cases) ? t.cases : []) used.add(c);
      for (const id of ids) if (!used.has(id)) errors.push(`case ${id} belongs to no task`);
    }
  }
  for (const t of tasks) {
    for (const c of Array.isArray(t?.cases) ? t.cases : []) {
      const m = typeof c === "string" ? c.match(CASE_ID) : null;
      if (!m) continue;
      const known = casesOf.get(m[1]);
      if (!known?.has(c)) errors.push(`${t.id}: case ${c} does not exist`);
    }
  }
}

function checkTasks(file, errors, info) {
  let data;
  try {
    data = JSON.parse(readFileSync(file, "utf8"));
  } catch (e) {
    errors.push(`invalid JSON: ${e.message}`);
    return;
  }
  if (!data || !Array.isArray(data.tasks)) {
    errors.push("expected an object { \"tasks\": [...] }");
    return;
  }
  const feature = featureDir(file, "tasks");
  const tasks = data.tasks;
  const byId = new Map();
  const counts = {};

  tasks.forEach((t, i) => {
    const at = `task #${i + 1}${t?.id ? ` (${t.id})` : ""}`;
    if (!t || typeof t !== "object") return errors.push(`${at}: not an object`);
    for (const f of TASK_FIELDS) if (!(f in t)) errors.push(`${at}: missing field "${f}"`);
    for (const f of Object.keys(t)) {
      if (!TASK_FIELDS.includes(f) && !OPTIONAL_TASK_FIELDS.includes(f)) errors.push(`${at}: unknown field "${f}"`);
    }
    if ("cases" in t && (!Array.isArray(t.cases) || t.cases.some((c) => typeof c !== "string" || !CASE_ID.test(c)))) {
      errors.push(`${at}: "cases" must be an array of case ids TC-NNN-<k>`);
    }
    if (typeof t.id !== "string" || !/^T\d+$/.test(t.id)) errors.push(`${at}: id must look like T<N>`);
    else if (byId.has(t.id)) errors.push(`${at}: duplicate id`);
    else byId.set(t.id, t);
    for (const f of ["title", "goal", "slice"]) {
      if (typeof t[f] !== "string" || !t[f].trim()) errors.push(`${at}: "${f}" must be a non-empty string`);
    }
    if (typeof t.slice === "string" && t.slice) {
      if (!SLICE_NAME.test(t.slice)) errors.push(`${at}: slice "${t.slice}" does not match NNN-kebab-case.md`);
      else if (!existsSync(join(feature, "slices", t.slice))) errors.push(`${at}: file slices/${t.slice} not found`);
    }
    if (!Array.isArray(t.criteria) || !t.criteria.length || t.criteria.some((c) => typeof c !== "string" || !c.trim())) {
      errors.push(`${at}: "criteria" must be a non-empty array of strings`);
    }
    if (!STATUSES.has(t.status)) errors.push(`${at}: status "${t.status}" is not one of ${[...STATUSES].join("/")}`);
    else counts[t.status] = (counts[t.status] ?? 0) + 1;
    if (!Array.isArray(t.dependsOn)) errors.push(`${at}: "dependsOn" must be an array`);
  });

  for (const t of byId.values()) {
    if (!Array.isArray(t.dependsOn)) continue;
    for (const d of t.dependsOn) {
      if (d === t.id) errors.push(`${t.id}: depends on itself`);
      else if (!byId.has(d)) errors.push(`${t.id}: dependency ${d} does not exist`);
      else if (STARTED.includes(t.status) && byId.get(d).status !== "done") {
        errors.push(`${t.id}: status ${t.status}, but dependency ${d} is not done`);
      }
    }
  }

  checkTaskCases(feature, tasks, errors);

  // Cycle detection over dependsOn.
  const state = new Map();
  const visit = (id, path) => {
    if (state.get(id) === "done") return;
    if (state.get(id) === "visiting") {
      errors.push(`dependency cycle: ${[...path, id].join(" -> ")}`);
      return;
    }
    state.set(id, "visiting");
    for (const d of byId.get(id)?.dependsOn ?? []) if (byId.has(d)) visit(d, [...path, id]);
    state.set(id, "done");
  };
  for (const id of byId.keys()) visit(id, []);

  const ready = [...byId.values()].filter(
    (t) => t.status === "todo" && (t.dependsOn ?? []).every((d) => byId.get(d)?.status === "done"),
  );
  info.push(
    `tasks: ${tasks.length}; ` +
      [...STATUSES].map((s) => `${s}: ${counts[s] ?? 0}`).join(", ") +
      `; ready: ${ready.map((t) => t.id).join(", ") || "—"}`,
  );
}

export function check(arg) {
  const file = resolve(arg);
  const errors = [];
  const info = [];
  const kind = kindOf(file);
  if (!existsSync(file)) errors.push("file not found");
  else if (!kind) errors.push("not spec.md, slices/*.md, cases/*.md, tasks.json or stale.txt");
  else if (kind === "tasks") checkTasks(file, errors, info);
  else if (kind === "cases") checkCases(file, errors, info);
  else if (kind === "stale") checkStale(dirname(file), errors);
  else checkMarkdown(file, kind, errors, info);
  if (kind && kind !== "stale" && existsSync(file)) checkStale(featureDir(file, kind), errors);
  return { arg, kind, errors, info };
}

function main(files) {
  if (!files.length) {
    console.error("usage: node check.mjs <spec.md|slices/NNN-*.md|cases/NNN-*.md|tasks.json|stale.txt> [...]");
    return 2;
  }
  let failed = false;
  for (const arg of files) {
    const { kind, errors, info } = check(arg);
    failed ||= errors.length > 0;
    console.log(`${errors.length ? "FAIL" : "PASS"} ${arg}${kind ? ` [${kind}]` : ""}`);
    for (const i of info) console.log(`  ${i}`);
    for (const e of errors) console.log(`  - ${e}`);
  }
  return failed ? 1 : 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}
