// Week of a date for the find-week skill: year, quarter and week number by the Monday rule.
import { quarterWeeks } from '../../create-structure/scripts/plan.mjs';

const DAY_MS = 24 * 60 * 60 * 1000;

// Strict YYYY-MM-DD to UTC midnight in ms; throws on anything that is not a real calendar date.
export function parseDate(input) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(input));
  if (!m) throw new Error(`date must be YYYY-MM-DD, got "${input}"`);
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const ms = Date.UTC(y, mo - 1, d);
  const check = new Date(ms);
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== mo - 1 || check.getUTCDate() !== d) {
    throw new Error(`not a calendar date: "${input}"`);
  }
  return ms;
}

// A week belongs to the quarter (and year) containing its Monday.
export function weekOf(input) {
  const ms = parseDate(input);
  const monday = ms - ((new Date(ms).getUTCDay() + 6) % 7) * DAY_MS;
  const mondayDate = new Date(monday);
  const year = mondayDate.getUTCFullYear();
  const quarter = Math.floor(mondayDate.getUTCMonth() / 3) + 1;
  const week = quarterWeeks(year, quarter).indexOf(mondayDate.toISOString().slice(0, 10)) + 1;
  return { year, quarter, week };
}
