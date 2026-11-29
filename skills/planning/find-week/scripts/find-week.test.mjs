import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { run, shiftedToday } from './find-week.mjs';

const script = path.join(path.dirname(fileURLToPath(import.meta.url)), 'find-week.mjs');
const cli = (...args) => spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });

test('today: before 04:00 it is still the previous day', () => {
  assert.equal(run(['today', '--now', '2026-11-28T01:30']), '2026-11-27 fri');
  assert.equal(run(['today', '--now', '2026-11-28T03:59']), '2026-11-27 fri');
  assert.equal(run(['today', '--now', '2026-11-28T04:00']), '2026-11-28 sat');
});

test('today: daytime keeps the date', () => {
  assert.equal(run(['today', '--now', '2026-11-29T12:00']), '2026-11-29 sun');
});

test('today: without --now the clock is used', () => {
  assert.equal(run(['today'], () => new Date(2026, 10, 29, 12, 0)), '2026-11-29 sun');
  assert.equal(shiftedToday(new Date(2026, 0, 1, 2, 0)), '2025-12-31 wed');
});

test('cli: errors give exit 1, stderr message and empty stdout', () => {
  for (const args of [['today', '--now', 'garbage'], ['today', '--now'], ['today', '--bogus', 'x'], ['--bogus']]) {
    const r = cli(...args);
    assert.equal(r.status, 1, args.join(' '));
    assert.equal(r.stdout, '');
    assert.notEqual(r.stderr, '');
  }
});

test('cli: today prints one line', () => {
  const r = cli('today', '--now', '2026-11-29T12:00');
  assert.equal(r.status, 0);
  assert.equal(r.stdout, '2026-11-29 sun\n');
});

test('--date: prints exactly the three lines', () => {
  const r = cli('--date', '2026-12-03');
  assert.equal(r.status, 0);
  assert.equal(r.stdout, 'year: 2026\nquarter: 4\nweek: 9\n');
  assert.equal(r.stderr, '');
});

test('--date: invalid or unparsable date gives exit 1 and empty stdout', () => {
  for (const bad of ['2026-11-31', 'tomorrow', '2026-1-1']) {
    const r = cli('--date', bad);
    assert.equal(r.status, 1, bad);
    assert.equal(r.stdout, '');
    assert.notEqual(r.stderr, '');
  }
  assert.equal(cli('--date').status, 1);
});
