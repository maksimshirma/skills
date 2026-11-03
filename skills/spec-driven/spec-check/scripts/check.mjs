#!/usr/bin/env node
// Mechanical checks for docs/<feature>/{spec.md, slices/NNN-*.md, tasks.json}.
// Usage: node check.mjs <file> [<file>...]
// Exit 0 = all PASS, 1 = at least one FAIL, 2 = usage error.

import { readFileSync, existsSync, readdirSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const SKILLS = resolve(here, "../..");

const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const SLICE_NAME = /^(\d{3})-([a-z0-9]+(-[a-z0-9]+)*)\.md$/;
const COMMENT = /<!--[\s\S]*?-->/g;
const MARKERS = /\b(TBD|TODO|FIXME)\b|\?\?\?/;
const EMPTY_VALUES = new Set(["", "—", "-", "none", "none."]);

const KINDS = {
  spec: {
    template: join(SKILLS, "spec-write/templates/spec.md"),
    maxLines: 150,
    maxChars: 8000,
    mayBeEmpty: new Set(["Slices"]),
  },
  slice: {
    template: join(SKILLS, "spec-slice/templates/slice.md"),
    maxLines: 60,
    maxChars: 3000,
    mayBeEmpty: new Set(["Tasks"]),
  },
};
const MUST_BE_EMPTY = "Open questions";
const STATUSES = new Set(["todo", "in_progress", "review", "done", "blocked"]);
const TASK_FIELDS = ["id", "title", "slice", "goal", "criteria", "status", "dependsOn"];

function kindOf(file) {
  const name = basename(file);
  if (name === "spec.md") return "spec";
  if (name === "tasks.json") return "tasks";
  if (basename(dirname(file)) === "slices" && name.endsWith(".md")) return "slice";
  return null;
}

function featureDir(file, kind) {
  return kind === "slice" ? dirname(dirname(file)) : dirname(file);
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

  const expected = parseSections(readFileSync(cfg.template, "utf8")).sections.map((s) => s.name);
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
    if (actual.includes("Source") && !/spec\.md/.test(body("Source"))) {
      errors.push("\"Source\" does not link to ../spec.md");
    }
    if (!existsSync(join(featureDir(file, kind), "spec.md"))) errors.push("feature spec.md not found next to slices/");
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
    for (const f of Object.keys(t)) if (!TASK_FIELDS.includes(f)) errors.push(`${at}: unknown field "${f}"`);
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
      else if (["in_progress", "review", "done"].includes(t.status) && byId.get(d).status !== "done") {
        errors.push(`${t.id}: status ${t.status}, but dependency ${d} is not done`);
      }
    }
  }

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

const files = process.argv.slice(2);
if (!files.length) {
  console.error("usage: node check.mjs <spec.md|slices/NNN-*.md|tasks.json> [...]");
  process.exit(2);
}

let failed = false;
for (const arg of files) {
  const file = resolve(arg);
  const errors = [];
  const info = [];
  const kind = kindOf(file);
  if (!existsSync(file)) errors.push("file not found");
  else if (!kind) errors.push("not spec.md, slices/*.md or tasks.json");
  else if (kind === "tasks") checkTasks(file, errors, info);
  else checkMarkdown(file, kind, errors, info);

  failed ||= errors.length > 0;
  console.log(`${errors.length ? "FAIL" : "PASS"} ${arg}${kind ? ` [${kind}]` : ""}`);
  for (const i of info) console.log(`  ${i}`);
  for (const e of errors) console.log(`  - ${e}`);
}
process.exit(failed ? 1 : 0);
