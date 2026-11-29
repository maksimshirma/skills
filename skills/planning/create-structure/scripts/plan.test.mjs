import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { buildPlan, findVaultRoot, loadConfig, parseYear, planYear, quarterWeeks, substitute, DEFAULT_CONFIG } from './plan.mjs';

function makeVault(files = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'planning-vault-'));
  fs.mkdirSync(path.join(root, '.obsidian'));
  for (const [rel, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), text);
  }
  return root;
}

test('config: defaults without .planning.json', () => {
  assert.deepEqual(loadConfig(makeVault()), DEFAULT_CONFIG);
});

test('config: taken per key, omitted keys keep defaults', () => {
  const root = makeVault({ '.planning.json': JSON.stringify({ planningDir: 'Plans', templates: { week: 'wk' } }) });
  assert.deepEqual(loadConfig(root), {
    planningDir: 'Plans',
    templatesDir: '_resources/templates',
    templates: { year: 'year-plan', quarter: 'quarter-plan', week: 'wk' },
  });
});

test('config: malformed config is an error', () => {
  for (const body of ['{oops', '[]', '{"planningDir":1}', '{"templates":{"year":5}}', '{"templatesDir":"../x"}', '{"templates":"x"}']) {
    const root = makeVault({ '.planning.json': body });
    assert.throws(() => loadConfig(root), /\.planning\.json/, body);
  }
});

test('year: validation', () => {
  assert.equal(parseYear('2027'), 2027);
  assert.equal(parseYear(1999), 1999);
  for (const bad of ['27', '20277', 'abcd', '2027.5', '-202']) assert.throws(() => parseYear(bad));
});

test('weeks: 2027 q1 is w1 (04.01) .. w13 (29.03)', () => {
  const weeks = quarterWeeks(2027, 1);
  assert.equal(weeks.length, 13);
  assert.equal(weeks[0], '2027-01-04');
  assert.equal(weeks[12], '2027-03-29');
});

test('weeks: a week belongs to the quarter of its Monday, never twice', () => {
  for (const year of [2026, 2027, 2028, 2032]) {
    const all = [1, 2, 3, 4].flatMap((q) => quarterWeeks(year, q));
    assert.equal(new Set(all).size, all.length);
    for (const monday of all) assert.equal(new Date(monday + 'T00:00:00Z').getUTCDay(), 1);
  }
  assert.equal(quarterWeeks(2027, 1).includes('2026-12-28'), false);
  assert.equal(quarterWeeks(2027, 4).at(-1), '2027-12-27');
});

test('year list: plan.md, four quarters and a note per Monday', () => {
  const notes = planYear(2027, DEFAULT_CONFIG);
  const paths = notes.map((n) => n.path);
  assert.ok(paths.includes('Planning/2027/plan.md'));
  for (const q of ['q1', 'q2', 'q3', 'q4']) assert.ok(paths.includes(`Planning/2027/${q}/${q}.md`));
  assert.ok(paths.includes('Planning/2027/q1/w13.md'));
  assert.equal(notes.filter((n) => n.kind === 'week').length, [1, 2, 3, 4].reduce((s, q) => s + quarterWeeks(2027, q).length, 0));
});

test('substitute: values per kind, other text untouched', () => {
  const values = { year: '2027', quarter: 'q1', week: 'w3', quarters: '  - "[[q1]]"\n  - "[[q2]]"' };
  const r = substitute('t: week-plan-{{year}}-{{quarter}}-{{week}} {{date}}', 'week', values, 'p.md');
  assert.equal(r.text, 't: week-plan-2027-q1-w3 {{date}}');
  assert.deepEqual(r.warnings, []);
  assert.equal(substitute('quarters:\n{{quarters}}', 'year', values, 'p.md').text, 'quarters:\n  - "[[q1]]"\n  - "[[q2]]"');
});

test('substitute: unavailable placeholder stays and warns', () => {
  const r = substitute('{{year}} {{week}} {{week}}', 'year', { year: '2027', quarters: '' }, 'Planning/2027/plan.md');
  assert.equal(r.text, '2027 {{week}} {{week}}');
  assert.deepEqual(r.warnings, ['placeholder {{week}} not replaced in Planning/2027/plan.md']);
});

test('plan: missing template gives an empty note and a warning', () => {
  const plan = buildPlan(makeVault(), 2027);
  const note = plan.notes.find((n) => n.path === 'Planning/2027/q1/w1.md');
  assert.equal(note.content, '');
  assert.deepEqual(note.warnings, ['No template _resources/templates/week-plan.md: Planning/2027/q1/w1.md created empty, add a template']);
});

test('plan: templates from the configured dir and names', () => {
  const root = makeVault({
    '.planning.json': JSON.stringify({ templatesDir: 'tpl', templates: { year: 'Y', quarter: 'Q', week: 'W' } }),
    'tpl/Y.md': 'year {{year}}\nquarters:\n{{quarters}}',
    'tpl/Q.md': 'quarter {{quarter}}',
    'tpl/W.md': 'week {{year}}-{{quarter}}-{{week}}',
  });
  const byPath = Object.fromEntries(buildPlan(root, 2027).notes.map((n) => [n.path, n]));
  assert.equal(byPath['Planning/2027/plan.md'].content, 'year 2027\nquarters:\n  - "[[q1]]"\n  - "[[q2]]"\n  - "[[q3]]"\n  - "[[q4]]"');
  assert.equal(byPath['Planning/2027/q2/q2.md'].content, 'quarter q2');
  assert.equal(byPath['Planning/2027/q1/w3.md'].content, 'week 2027-q1-w3');
  assert.equal(byPath['Planning/2027/q1/w3.md'].monday, '2027-01-18');
});

test('plan: complete year gives nothing to create, partial year only the missing', () => {
  const root = makeVault();
  const all = buildPlan(root, 2027).notes;
  assert.ok(all.length > 50);
  for (const n of all) {
    fs.mkdirSync(path.dirname(path.join(root, n.path)), { recursive: true });
    fs.writeFileSync(path.join(root, n.path), 'user content');
  }
  const done = buildPlan(root, 2027);
  assert.equal(done.notes.length, 0);
  assert.equal(done.skipped.length, all.length);

  fs.rmSync(path.join(root, 'Planning/2027/q3/w5.md'));
  fs.rmSync(path.join(root, 'Planning/2027/q2/q2.md'));
  const partial = buildPlan(root, 2027);
  assert.deepEqual(partial.notes.map((n) => n.path).sort(), ['Planning/2027/q2/q2.md', 'Planning/2027/q3/w5.md']);
  assert.equal(partial.skipped.length, all.length - 2);
  assert.equal(fs.readFileSync(path.join(root, 'Planning/2027/plan.md'), 'utf8'), 'user content');
});

test('vault root: nearest ancestor with .obsidian', () => {
  const root = makeVault({ 'a/b/c.txt': '' });
  assert.equal(findVaultRoot(path.join(root, 'a/b')), root);
  assert.equal(findVaultRoot(fs.mkdtempSync(path.join(os.tmpdir(), 'novault-'))), null);
});
