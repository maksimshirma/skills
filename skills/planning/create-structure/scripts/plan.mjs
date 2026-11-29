#!/usr/bin/env node
// Planner for the create-structure skill: computes the notes of a planning year and prints JSON.
// Read-only: never writes into the vault. Usage: node plan.mjs <YYYY> [--vault <root>]
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const DEFAULT_CONFIG = {
  planningDir: 'Planning',
  templatesDir: '_resources/templates',
  templates: { year: 'year-plan', quarter: 'quarter-plan', week: 'week-plan' },
};

const KINDS = ['year', 'quarter', 'week'];
const AVAILABLE = {
  year: ['year', 'quarters'],
  quarter: ['year', 'quarter', 'quarters'],
  week: ['year', 'quarter', 'week'],
};
const DAY_MS = 24 * 60 * 60 * 1000;

export function findVaultRoot(startDir) {
  let dir = path.resolve(startDir);
  for (;;) {
    if (fs.existsSync(path.join(dir, '.obsidian'))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

function checkRelativeDir(key, value) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`.planning.json: "${key}" must be a non-empty string`);
  }
  if (path.isAbsolute(value) || value.split(/[\\/]/).includes('..')) {
    throw new Error(`.planning.json: "${key}" must be a path relative to the vault root without ".."`);
  }
  return value.replace(/\\/g, '/').replace(/\/+$/, '');
}

export function loadConfig(vaultRoot) {
  const config = { ...DEFAULT_CONFIG, templates: { ...DEFAULT_CONFIG.templates } };
  const file = path.join(vaultRoot, '.planning.json');
  if (!fs.existsSync(file)) return config;

  let raw;
  try {
    raw = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    throw new Error(`.planning.json is not valid JSON: ${e.message}`);
  }
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('.planning.json must be a JSON object');
  }
  for (const key of ['planningDir', 'templatesDir']) {
    if (key in raw) config[key] = checkRelativeDir(key, raw[key]);
  }
  if ('templates' in raw) {
    if (raw.templates === null || typeof raw.templates !== 'object' || Array.isArray(raw.templates)) {
      throw new Error('.planning.json: "templates" must be an object');
    }
    for (const kind of KINDS) {
      if (!(kind in raw.templates)) continue;
      const name = raw.templates[kind];
      if (typeof name !== 'string' || name.trim() === '' || /[\\/]/.test(name)) {
        throw new Error(`.planning.json: "templates.${kind}" must be a file name without folders`);
      }
      config.templates[kind] = name;
    }
  }
  return config;
}

// Returns { relPath, text } where text is null when the template file is missing.
export function readTemplate(vaultRoot, config, kind) {
  const relPath = `${config.templatesDir}/${config.templates[kind]}.md`;
  const file = path.join(vaultRoot, relPath);
  const text = fs.existsSync(file) && fs.statSync(file).isFile() ? fs.readFileSync(file, 'utf8') : null;
  return { relPath, text };
}

// Replaces the placeholders available for the note kind; the rest stays as is.
// Returns { text, warnings }.
export function substitute(text, kind, values, notePath) {
  const warnings = [];
  const out = text.replace(/\{\{(year|quarter|week|quarters)\}\}/g, (match, name) => {
    if (AVAILABLE[kind].includes(name)) return values[name];
    const warning = `placeholder ${match} not replaced in ${notePath}`;
    if (!warnings.includes(warning)) warnings.push(warning);
    return match;
  });
  return { text: out, warnings };
}

export function parseYear(input) {
  if (!/^\d{4}$/.test(String(input))) throw new Error(`year must be a four-digit integer, got "${input}"`);
  return Number(input);
}

const iso = (ms) => new Date(ms).toISOString().slice(0, 10);

// Mondays of a quarter: a week belongs to the quarter containing its Monday.
export function quarterWeeks(year, quarter) {
  const start = Date.UTC(year, 3 * (quarter - 1), 1);
  const end = Date.UTC(year, 3 * quarter, 1);
  const offset = (8 - new Date(start).getUTCDay()) % 7; // days to the first Monday on or after start
  const weeks = [];
  for (let ms = start + offset * DAY_MS; ms < end; ms += 7 * DAY_MS) weeks.push(iso(ms));
  return weeks;
}

// All notes of the year: { path (vault-relative), kind, values, monday? }.
export function planYear(year, config) {
  const quarters = [1, 2, 3, 4].map((n) => `q${n}`);
  const base = `${config.planningDir}/${year}`;
  const quartersValue = quarters.map((q) => `  - "[[${q}]]"`).join('\n');
  const notes = [
    { path: `${base}/plan.md`, kind: 'year', values: { year: String(year), quarters: quartersValue } },
  ];
  quarters.forEach((q, i) => {
    const values = { year: String(year), quarter: q, quarters: quartersValue };
    notes.push({ path: `${base}/${q}/${q}.md`, kind: 'quarter', values });
    quarterWeeks(year, i + 1).forEach((monday, k) => {
      notes.push({
        path: `${base}/${q}/w${k + 1}.md`,
        kind: 'week',
        values: { ...values, week: `w${k + 1}` },
        monday,
      });
    });
  });
  return notes;
}

// Builds the JSON the agent works from. Reads the vault, never writes.
export function buildPlan(vaultRoot, yearInput) {
  const year = parseYear(yearInput);
  const config = loadConfig(vaultRoot);
  const templates = Object.fromEntries(KINDS.map((kind) => [kind, readTemplate(vaultRoot, config, kind)]));
  const created = [];
  const skipped = [];
  for (const note of planYear(year, config)) {
    if (fs.existsSync(path.join(vaultRoot, note.path))) {
      skipped.push(note.path);
      continue;
    }
    const { relPath, text: template } = templates[note.kind];
    const warnings = [];
    let content = '';
    if (template === null) {
      warnings.push(`No template ${relPath}: ${note.path} created empty, add a template`);
    } else {
      const result = substitute(template, note.kind, note.values, note.path);
      content = result.text;
      warnings.push(...result.warnings);
    }
    const entry = { path: note.path, kind: note.kind, content, warnings };
    if (note.monday) entry.monday = note.monday;
    created.push(entry);
  }
  return {
    vault: { root: vaultRoot, name: path.basename(vaultRoot) },
    config,
    year,
    notes: created,
    skipped,
  };
}

function main(argv) {
  const args = argv.slice(2);
  let vaultArg = null;
  const rest = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--vault') vaultArg = args[++i];
    else rest.push(args[i]);
  }
  if (rest.length !== 1) throw new Error('usage: node plan.mjs <YYYY> [--vault <root>]');
  const vaultRoot = vaultArg ? path.resolve(vaultArg) : findVaultRoot(process.cwd());
  if (!vaultRoot || !fs.existsSync(path.join(vaultRoot, '.obsidian'))) {
    throw new Error('Obsidian vault not found: no .obsidian folder in the current directory or any parent');
  }
  process.stdout.write(JSON.stringify(buildPlan(vaultRoot, rest[0]), null, 2) + '\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    main(process.argv);
  } catch (e) {
    process.stderr.write(`error: ${e.message}\n`);
    process.exit(1);
  }
}
