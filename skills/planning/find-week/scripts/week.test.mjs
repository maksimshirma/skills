import test from 'node:test';
import assert from 'node:assert/strict';
import { parseDate, weekOf } from './week.mjs';

test('weekOf: reference dates', () => {
  assert.deepEqual(weekOf('2026-12-03'), { year: 2026, quarter: 4, week: 9 });
  assert.deepEqual(weekOf('2027-01-01'), { year: 2026, quarter: 4, week: 13 });
  assert.deepEqual(weekOf('2027-01-04'), { year: 2027, quarter: 1, week: 1 });
  assert.deepEqual(weekOf('2024-10-04'), { year: 2024, quarter: 3, week: 14 });
});

test('weekOf: Monday and Sunday of one week give the same answer', () => {
  assert.deepEqual(weekOf('2026-11-30'), weekOf('2026-12-06'));
  assert.deepEqual(weekOf('2026-11-30'), { year: 2026, quarter: 4, week: 9 });
});

test('weekOf: days before the first Monday of a quarter belong to the previous quarter', () => {
  assert.deepEqual(weekOf('2026-10-01'), { year: 2026, quarter: 3, week: 13 });
});

test('parseDate: rejects malformed and non-existent dates', () => {
  for (const bad of ['2026-11-31', '2026-13-01', '2026-1-1', 'tomorrow', '', '2026-02-29']) {
    assert.throws(() => parseDate(bad), undefined, bad);
  }
  assert.doesNotThrow(() => parseDate('2028-02-29'));
});
