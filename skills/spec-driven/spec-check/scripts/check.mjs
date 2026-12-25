#!/usr/bin/env node
// Mechanical checks for docs/<feature>/{spec.md, acceptance.feature, acceptance-tests.txt, red-run.txt, tasks.json}.
// Usage: node check.mjs <file> [<file>...] | zones <docs/<feature>> [--base <rev>]
// Exit 0 = all PASS, 1 = at least one FAIL, 2 = usage error.

import { execSync } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const COMMENT = /<!--[\s\S]*?-->/g;
const MARKERS = /\b(TBD|TODO|FIXME)\b|\?\?\?/;
const EMPTY_VALUES = new Set(["", "—", "-", "none", "none."]);

// The section list mirrors spec-write/templates/spec.md; scripts/scripts.test.mjs keeps them equal.
// It is embedded so every copy of this script works inside any skill folder.
const KINDS = {
  spec: {
    sections: ["Type", "Purpose", "Scope", "How it works", "Decisions", "Open questions", "Acceptance criteria"],
    maxLines: 150,
    maxChars: 8000,
    mayBeEmpty: new Set(),
  },
};
const MUST_BE_EMPTY = "Open questions";
// Task cycle: todo -> implement -> review -> done; blocked from any status;
// a return to todo from any status is allowed (the script does not check transitions).
const STATUSES = new Set(["todo", "implement", "review", "done", "blocked"]);
const STARTED = ["implement", "review", "done"];
const TASK_FIELDS = ["id", "title", "goal", "criteria", "status", "dependsOn"];
const OPTIONAL_TASK_FIELDS = ["kind", "scenarios"];
const SCENARIO_ID = /^s\d+$/;

function kindOf(file) {
  const name = basename(file);
  if (name === "spec.md") return "spec";
  if (name === "tasks.json") return "tasks";
  if (name === "stale.txt") return "stale";
  if (name === "acceptance-tests.txt") return "acceptance-tests";
  if (name === "acceptance.feature") return "feature";
  if (name === "red-run.txt") return "red-run";
  return null;
}

function featureDir(file) {
  return dirname(file);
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

// docs/<feature>/acceptance-tests.txt lists the executable acceptance test files written by
// write-acceptance, one path per line, relative to the project root (the script's cwd).
function checkAcceptanceTests(file, errors, info) {
  const lines = readFileSync(file, "utf8").split("\n").map((l) => l.trim()).filter(Boolean);
  if (!lines.length) errors.push("no acceptance test files listed");
  const seen = new Set();
  for (const line of lines) {
    if (seen.has(line)) errors.push(`duplicate path: ${line}`);
    seen.add(line);
    if (!existsSync(resolve(line))) errors.push(`file not found (from the project root): ${line}`);
  }
  if (!existsSync(join(featureDir(file), "red-run.txt"))) {
    errors.push("red-run.txt not found next to acceptance-tests.txt: write-acceptance saves the red run there");
  }
  info.push(`acceptance test files: ${lines.length}`);
}

// docs/<feature>/red-run.txt is the red run saved by write-acceptance: the header lines
// `run at:`, `command:`, `exit code:` followed by the raw runner output.
function checkRedRun(file, errors, info) {
  const text = readFileSync(file, "utf8");
  if (!text.trim()) errors.push("empty red run");
  if (!/^run at:\s*\S/m.test(text)) errors.push('no "run at: <timestamp>" line');
  if (!/^command:\s*\S/m.test(text)) errors.push('no "command: <cmd>" line');
  const code = text.match(/^exit code:\s*(\d+)\s*$/m);
  if (!code) errors.push('no "exit code: <n>" line');
  else if (Number(code[1]) === 0) errors.push("exit code 0: the run was green, not red");
  info.push("red run saved");
}

// Numbers of the spec criteria `- [ ] AC<n>: ...` (comments stripped by the caller).
function criteriaLines(specText) {
  const doc = parseSections(specText.replace(COMMENT, ""));
  const body = doc.sections.find((x) => x.name === "Acceptance criteria")?.body ?? "";
  return body.split("\n").filter((l) => /^\s*- \[[ xX]\]/.test(l));
}

export function specCriteria(specText) {
  const numbers = [];
  for (const l of criteriaLines(specText)) {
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

  const feature = basename(featureDir(file));
  if (!KEBAB.test(feature)) errors.push(`feature folder "${feature}" is not kebab-case`);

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
  if (kind === "spec") {
    if (actual.includes("Type")) {
      const type = body("Type").replace(/[`*_.]/g, "").trim().toLowerCase();
      if (type !== "feature" && type !== "tech-debt") errors.push(`"Type" must be "feature" or "tech-debt", got: "${type}"`);
    }
    const cl = criteriaLines(text);
    const numbered = specCriteria(text);
    if (numbered.length) {
      if (numbered.length !== cl.length) errors.push("acceptance criteria are numbered AC<n> only in part: number all or none");
      else if (numbered.some((n, i) => n !== i + 1)) errors.push(`acceptance criteria must be numbered AC1..AC${numbered.length} in order`);
    }
  }
}

const STEP_KEYWORDS = /^(Given|When|Then|And|But) (.+)$/;

// Parses acceptance.feature: tags, scenarios and their steps; problems carry line numbers.
export function parseFeature(text) {
  const scenarios = [];
  const problems = [];
  let feature = null;
  let background = false;
  let cur = null;
  let pendingTags = null;
  text.split("\n").forEach((raw, idx) => {
    const n = idx + 1;
    const line = raw.trim();
    if (!line || line.startsWith("#")) return;
    if (line.startsWith("@")) {
      pendingTags = [...(pendingTags ?? []), ...line.split(/\s+/).map((t) => t.replace(/^@/, ""))];
      cur = null;
      return;
    }
    const head = line.match(/^(Feature|Background|Rule|Scenario|Scenario Outline): ?(.*)$/);
    if (head) {
      const [, kw, title] = head;
      if (kw === "Feature") {
        if (pendingTags) problems.push(`line ${n}: tags not attached to a scenario`);
        feature = title.trim();
        background = false;
        cur = null;
        pendingTags = null;
        return;
      }
      if (kw === "Background") {
        if (pendingTags) problems.push(`line ${n}: tags not attached to a scenario`);
        if (scenarios.length) problems.push(`line ${n}: Background must come before the scenarios`);
        background = true;
        cur = null;
        pendingTags = null;
        return;
      }
      if (kw === "Rule") {
        problems.push(`line ${n}: Rule: is not supported; one Feature per file`);
        cur = null;
        pendingTags = null;
        return;
      }
      cur = { title: title.trim(), line: n, tags: pendingTags ?? [], steps: [] };
      pendingTags = null;
      background = false;
      scenarios.push(cur);
      return;
    }
    const step = line.match(STEP_KEYWORDS);
    if (step) {
      if (cur) {
        cur.steps.push({ kw: step[1], text: step[2], line: n });
        return;
      }
      if (background) return;
      problems.push(`line ${n}: step outside a scenario`);
      return;
    }
    problems.push(`line ${n}: unexpected line`);
  });
  if (pendingTags) problems.push("tags at the end of the file are not attached to a scenario");
  return { feature, scenarios, problems };
}

function checkFeatureFile(file, errors, info) {
  const raw = readFileSync(file, "utf8");
  const feature = basename(featureDir(file));
  if (!KEBAB.test(feature)) errors.push(`feature folder "${feature}" is not kebab-case`);
  const specPath = join(featureDir(file), "spec.md");
  const spec = existsSync(specPath) ? readFileSync(specPath, "utf8").replace(COMMENT, "") : null;
  if (!spec) errors.push("spec.md not found next to acceptance.feature");
  const criteria = spec ? specCriteria(spec) : [];
  if (spec && !criteria.length) errors.push("spec has no numbered criteria AC<n> for the scenarios to cover");

  const { feature: name, scenarios, problems } = parseFeature(raw);
  errors.push(...problems);
  if (!name) errors.push("no `Feature:` line");
  if (!scenarios.length) errors.push("no scenarios");
  const covered = new Set();
  const perEntry = {};
  scenarios.forEach((sc, i) => {
    const at = `Scenario "${sc.title || `line ${sc.line}`}"`;
    if (!sc.title) errors.push(`line ${sc.line}: Scenario without a title`);
    const ids = sc.tags.filter((t) => /^s\d+$/.test(t));
    if (!ids.length) errors.push(`${at}: no @s<N> id tag`);
    else if (ids.length > 1) errors.push(`${at}: several @s<N> tags`);
    else if (Number(ids[0].slice(1)) !== i + 1) {
      errors.push(`${at}: @s${ids[0].slice(1)} out of order (expected @s${i + 1})`);
    }
    const entries = sc.tags.filter((t) => !/^s\d+$/.test(t) && !/^ac\d+$/.test(t));
    if (!entries.length) errors.push(`${at}: no entry-point tag (@api, @ui, ...)`);
    else for (const e of entries) perEntry[e] = (perEntry[e] ?? 0) + 1;
    const acs = sc.tags.filter((t) => /^ac\d+$/.test(t)).map((t) => Number(t.slice(2)));
    if (!acs.length) errors.push(`${at}: no @ac<N> coverage tag`);
    for (const n of acs) {
      if (criteria.length && !criteria.includes(n)) errors.push(`${at}: covers AC${n}, but the spec has no such criterion`);
      else covered.add(n);
    }
    if (!sc.steps.length) errors.push(`${at}: no steps`);
    const kws = new Set(sc.steps.map((s) => s.kw));
    for (const kw of ["Given", "When", "Then"]) {
      if (!kws.has(kw)) errors.push(`${at}: no ${kw} step`);
    }
  });
  for (const n of criteria) if (!covered.has(n)) errors.push(`criterion AC${n} has no scenario`);
  info.push(`scenarios: ${scenarios.length}; ${Object.entries(perEntry).map(([e, n]) => `${e}: ${n}`).join(", ")}`);
}

// Tasks and scenarios: a feature with acceptance.feature needs exactly one acceptance task
// (first, no dependencies) that every other task depends on directly or through the chain;
// every scenario belongs to at least one non-acceptance task; every scenario a task names exists.
function checkTaskScenarios(feature, tasks, errors) {
  const featureFile = join(feature, "acceptance.feature");
  if (!existsSync(featureFile)) {
    for (const t of tasks) {
      if (t?.kind === "acceptance") errors.push(`${t.id ?? "task"}: kind "acceptance", but acceptance.feature does not exist`);
      if (Array.isArray(t?.scenarios)) errors.push(`${t.id ?? "task"}: "scenarios", but acceptance.feature does not exist`);
    }
    return;
  }
  const ids = parseFeature(readFileSync(featureFile, "utf8")).scenarios.map((_, i) => `s${i + 1}`);
  const acceptance = tasks.filter((t) => t?.kind === "acceptance");
  if (acceptance.length !== 1) {
    errors.push(`exactly one task with kind "acceptance" is required, found ${acceptance.length}`);
  } else {
    const a = acceptance[0];
    if (Array.isArray(a.dependsOn) && a.dependsOn.length) errors.push(`${a.id}: the acceptance task must not depend on other tasks`);
    const byId = new Map(tasks.filter((t) => typeof t?.id === "string").map((t) => [t.id, t]));
    const reaches = (id, target, seen = new Set()) => {
      if (id === target) return true;
      if (seen.has(id)) return false;
      seen.add(id);
      return (byId.get(id)?.dependsOn ?? []).some((d) => reaches(d, target, seen));
    };
    for (const t of tasks) {
      if (t === a) continue;
      if (typeof t?.id === "string" && !reaches(t.id, a.id)) {
        errors.push(`${t.id}: does not depend on the acceptance task ${a.id}`);
      }
    }
  }
  const used = new Set();
  for (const t of tasks) {
    if (t?.kind === "acceptance" && Array.isArray(t.scenarios)) {
      errors.push(`${t.id}: the acceptance task carries no "scenarios"`);
    }
    for (const s of Array.isArray(t?.scenarios) ? t.scenarios : []) {
      if (!ids.includes(s)) errors.push(`${t.id ?? "task"}: scenario ${s} does not exist`);
      else used.add(s);
    }
  }
  for (const s of ids) if (!used.has(s)) errors.push(`scenario ${s} belongs to no task`);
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
  const feature = featureDir(file);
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
    if ("kind" in t && t.kind !== "acceptance") errors.push(`${at}: "kind" must be "acceptance"`);
    if ("scenarios" in t && (!Array.isArray(t.scenarios) || t.scenarios.some((s) => typeof s !== "string" || !SCENARIO_ID.test(s)))) {
      errors.push(`${at}: "scenarios" must be an array of scenario ids s<N>`);
    }
    if (typeof t.id !== "string" || !/^T\d+$/.test(t.id)) errors.push(`${at}: id must look like T<N>`);
    else if (byId.has(t.id)) errors.push(`${at}: duplicate id`);
    else byId.set(t.id, t);
    for (const f of ["title", "goal"]) {
      if (typeof t[f] !== "string" || !t[f].trim()) errors.push(`${at}: "${f}" must be a non-empty string`);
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

  checkTaskScenarios(feature, tasks, errors);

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

// zones <docs/<feature>> [--base <rev>]: freedom-map enforcement.
// Reads freedom-map.yml in the project root (cwd), takes the changed files (git status plus
// git diff --base, default HEAD) and sorts them by zone. Precedence on multi-zone paths:
// red beats yellow beats green. A path in no zone counts as red. A red or unlisted path passes
// only with a line `path — reason — approved by <name>, YYYY-MM-DD` in docs/<feature>/approvals.txt.
// Files under docs/ are pipeline artifacts, not code: skipped. No freedom-map.yml (or no globs
// in it): every path counts as green, said out loud — same as the skill prose.

// Minimal flat YAML: zone keys (green/yellow/red) with `- glob` items, plus the optional
// scalar `canonical: <path>`; other keys are ignored.
export function parseFreedomMap(text) {
  const zones = { green: [], yellow: [], red: [] };
  let canonical = null;
  let cur = null;
  for (const raw of text.split("\n")) {
    const line = raw.replace(/(^|\s)#.*$/, "").trimEnd();
    if (!line.trim()) continue;
    if (/^\s*-\s/.test(line)) {
      if (cur) zones[cur].push(line.match(/^\s*-\s*(.+)$/)[1].trim().replace(/^["']|["']$/g, ""));
      continue;
    }
    const head = line.match(/^([A-Za-z][\w-]*):\s*(.*)$/);
    if (head && head[1] === "canonical") {
      canonical = head[2].trim().replace(/^["']|["']$/g, "") || null;
      cur = null;
    } else {
      cur = head && zones[head[1]] ? head[1] : null;
    }
  }
  return { ...zones, canonical };
}

// Gitignore-style path globs: `*` and `?` stay inside a segment, a standalone `**` crosses segments.
export function globToRegex(glob) {
  const parts = glob.split("/").map((seg) => {
    if (seg === "**") return ".*";
    let s = "";
    for (const ch of seg) {
      if (ch === "*") s += "[^/]*";
      else if (ch === "?") s += "[^/]";
      else s += ch.replace(/[.+^${}()|[\]\\]/g, "\\$&");
    }
    return s;
  });
  return new RegExp(`^${parts.join("/")}$`);
}

// Only the path before the first " — " is structural; the rest is free text for the human.
export function parseApprovals(text) {
  const approvals = new Map();
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const sep = line.indexOf(" — ");
    const path = (sep === -1 ? line : line.slice(0, sep)).trim();
    approvals.set(path, sep === -1 ? "" : line.slice(sep + 3).trim());
  }
  return approvals;
}

const ZONE_PRECEDENCE = ["red", "yellow", "green"];

function zoneOf(path, compiled) {
  for (const zone of ZONE_PRECEDENCE) {
    if (compiled[zone].some((re) => re.test(path))) return zone;
  }
  return null;
}

function changedFiles(base, errors, info) {
  const files = new Set();
  const run = (cmd) => {
    try {
      return execSync(cmd, { encoding: "utf8" }).toString();
    } catch (e) {
      errors.push(`git failed: ${String(e.stderr?.toString() ?? e.message).split("\n")[0]}`);
      return "";
    }
  };
  for (const line of run("git status --porcelain -uall").split("\n")) {
    const p = line.slice(3).trim().replace(/^"|"$/g, "").split(" -> ").pop();
    if (p) files.add(p);
  }
  // A repo with no commits yet has no HEAD to diff against; git status already covers the work.
  let haveBase = false;
  try {
    execSync(`git rev-parse --verify --quiet ${base}~0`, { stdio: ["ignore", "ignore", "ignore"] });
    haveBase = true;
  } catch {}
  if (haveBase) {
    for (const line of run(`git diff --name-only ${base}`).split("\n")) {
      if (line.trim()) files.add(line.trim());
    }
  } else if (base !== "HEAD") {
    errors.push(`base revision not found: ${base}`);
  } else {
    info.push("no commits yet: git status only");
  }
  return [...files];
}

export function checkZones(featureArg, base, errors, info) {
  const feature = resolve(featureArg);
  const name = basename(feature);
  if (!KEBAB.test(name)) errors.push(`feature folder "${name}" is not kebab-case`);
  checkStale(feature, errors);

  const mapFile = resolve("freedom-map.yml");
  if (!existsSync(mapFile)) {
    info.push("freedom-map.yml not found: every path counts as green; propose creating the map");
    return;
  }
  const { canonical, ...zones } = parseFreedomMap(readFileSync(mapFile, "utf8"));
  if (canonical) {
    if (existsSync(resolve(canonical))) info.push(`canonical: ${canonical}`);
    else errors.push(`canonical path not found: ${canonical} — the reference rotted; ask the user to re-point or drop it`);
  }
  if (![...zones.green, ...zones.yellow, ...zones.red].length) {
    info.push("freedom-map.yml has no zone globs: every path counts as green");
    return;
  }
  const compiled = {
    green: zones.green.map(globToRegex),
    yellow: zones.yellow.map(globToRegex),
    red: zones.red.map(globToRegex),
  };
  const approvalsFile = join(feature, "approvals.txt");
  const approvals = existsSync(approvalsFile) ? parseApprovals(readFileSync(approvalsFile, "utf8")) : new Map();

  const files = changedFiles(base, errors, info).filter((f) => !f.startsWith("docs/")).sort();
  const counts = {};
  for (const path of files) {
    const zone = zoneOf(path, compiled);
    if (zone === "green" || zone === "yellow") {
      info.push(`${zone}\t${path}`);
      counts[zone] = (counts[zone] ?? 0) + 1;
      continue;
    }
    if (approvals.has(path)) {
      info.push(`approved\t${path}${approvals.get(path) ? ` (${approvals.get(path)})` : ""}`);
      counts.approved = (counts.approved ?? 0) + 1;
      continue;
    }
    errors.push(
      `${path} — ${zone === "red" ? "red zone" : "listed in no zone (counts as red)"} without an approval line in approvals.txt`,
    );
  }
  info.push(
    `changed files: ${files.length}` +
      ["green", "yellow", "approved"].map((z) => `; ${z}: ${counts[z] ?? 0}`).join(""),
  );
}

function zonesMain(args) {
  let feature = null;
  let base = "HEAD";
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--base") base = args[++i] ?? "";
    else feature = args[i];
  }
  if (!feature) {
    console.error("usage: node check.mjs zones <docs/<feature>> [--base <rev>]");
    return 2;
  }
  const errors = [];
  const info = [];
  checkZones(feature, base, errors, info);
  console.log(`${errors.length ? "FAIL" : "PASS"} zones ${feature}`);
  for (const i of info) console.log(`  ${i}`);
  for (const e of errors) console.log(`  - ${e}`);
  return errors.length ? 1 : 0;
}

export function check(arg) {
  const file = resolve(arg);
  const errors = [];
  const info = [];
  const kind = kindOf(file);
  if (!existsSync(file)) errors.push("file not found");
  else if (!kind) errors.push("not spec.md, acceptance.feature, acceptance-tests.txt, red-run.txt, tasks.json or stale.txt");
  else if (kind === "tasks") checkTasks(file, errors, info);
  else if (kind === "feature") checkFeatureFile(file, errors, info);
  else if (kind === "acceptance-tests") checkAcceptanceTests(file, errors, info);
  else if (kind === "red-run") checkRedRun(file, errors, info);
  else if (kind === "stale") checkStale(dirname(file), errors);
  else checkMarkdown(file, kind, errors, info);
  if (kind && kind !== "stale" && existsSync(file)) checkStale(featureDir(file), errors);
  return { arg, kind, errors, info };
}

function main(args) {
  if (args[0] === "zones") return zonesMain(args.slice(1));
  const files = args;
  if (!files.length) {
    console.error("usage: node check.mjs <spec.md|acceptance.feature|acceptance-tests.txt|red-run.txt|tasks.json|stale.txt> [...] | zones <docs/<feature>> [--base <rev>]");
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
