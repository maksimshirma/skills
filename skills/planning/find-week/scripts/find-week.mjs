#!/usr/bin/env node
// Date arithmetic for the find-week skill.
// Usage: node find-week.mjs today [--now <ISO datetime>]
//        node find-week.mjs --date <YYYY-MM-DD>
// Reads no vault files. Any error: message on stderr, empty stdout, exit 1.
import { pathToFileURL } from 'node:url';
import { weekOf } from './week.mjs';

const DAY_SHIFT_MS = 4 * 60 * 60 * 1000;
const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const pad = (n) => String(n).padStart(2, '0');

// Local date of the moment shifted back by 4 hours: before 04:00 it is still the previous day.
export function shiftedToday(now) {
  const d = new Date(now.getTime() - DAY_SHIFT_MS);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${WEEKDAYS[d.getDay()]}`;
}

export function parseNow(value) {
  const now = new Date(value);
  if (!/^\d{4}-\d{2}-\d{2}/.test(value) || Number.isNaN(now.getTime())) {
    throw new Error(`--now must be an ISO datetime, got "${value}"`);
  }
  return now;
}

export function run(argv, clock = () => new Date()) {
  const [first, ...rest] = argv;
  if (first === 'today') {
    let now = null;
    for (let i = 0; i < rest.length; i += 2) {
      if (rest[i] !== '--now' || rest[i + 1] === undefined) throw new Error(`unknown argument "${rest[i]}"`);
      now = parseNow(rest[i + 1]);
    }
    return shiftedToday(now ?? clock());
  }
  if (first === '--date' && rest.length === 1) {
    const { year, quarter, week } = weekOf(rest[0]);
    return `year: ${year}\nquarter: ${quarter}\nweek: ${week}`;
  }
  throw new Error('usage: find-week.mjs today [--now <ISO datetime>] | --date <YYYY-MM-DD>');
}

function main(argv) {
  try {
    process.stdout.write(`${run(argv)}\n`);
  } catch (e) {
    process.stderr.write(`${e.message}\n`);
    process.exit(1);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv.slice(2));
