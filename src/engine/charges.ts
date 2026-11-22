import { addDays, daysBetween, isRealDate } from './calendar.ts';

/** One price band. Bands follow the free days in order; `toDay` is the last day of the band counted from day 1, as tariffs print it
 *  ("days 8–14"). The last band is open-ended (`toDay: null`). */
export interface Tier {
  toDay: number | null;
  rate: number;
}

/** One charge clock: container demurrage, container detention, combined D&D, or wagon idle time. */
export interface ClockInput {
  start: string;
  /** null while the equipment is still out: the clock is counted to `asOf`. */
  end: string | null;
  /** Most tariffs count the start day as day 1. */
  firstDayCounts: boolean;
  freeDays: number;
  tiers: Tier[];
}

export type ClockError = 'start' | 'end' | 'endBeforeStart' | 'freeDays' | 'noTiers' | 'tierRate' | 'tierOrder' | 'lastTierOpen';

export interface TierRow {
  from: number;
  to: number | null;
  rate: number;
  days: number;
  subtotal: number;
}

export interface ClockResult {
  ok: true;
  endUsed: string;
  ongoing: boolean;
  daysUsed: number;
  freeDays: number;
  freeDaysUsed: number;
  chargeableDays: number;
  /** The date of the last free day, or null when there are no free days. */
  lastFreeDate: string | null;
  /** The date the first charged day falls on. */
  firstChargeDate: string;
  rows: TierRow[];
  total: number;
  /** The rate of the next day, for a clock that is still running. */
  nextDayRate: number;
}

export type ClockOutcome = ClockResult | { ok: false; errors: ClockError[] };

const isWhole = (n: number) => Number.isInteger(n) && n >= 0;

export function validateClock(c: ClockInput): ClockError[] {
  const errors: ClockError[] = [];
  if (!isRealDate(c.start)) errors.push('start');
  if (c.end !== null && !isRealDate(c.end)) errors.push('end');
  if (!errors.length && c.end !== null && daysBetween(c.start, c.end) < 0) errors.push('endBeforeStart');
  if (!isWhole(c.freeDays)) errors.push('freeDays');
  if (!c.tiers.length) errors.push('noTiers');
  if (c.tiers.some((t) => !(Number.isFinite(t.rate) && t.rate >= 0))) errors.push('tierRate');
  let prev = isWhole(c.freeDays) ? c.freeDays : 0;
  c.tiers.forEach((t, i) => {
    const last = i === c.tiers.length - 1;
    if (t.toDay === null) {
      if (!last && !errors.includes('tierOrder')) errors.push('tierOrder');
      return;
    }
    if (!isWhole(t.toDay) || t.toDay <= prev) {
      if (!errors.includes('tierOrder')) errors.push('tierOrder');
    } else prev = t.toDay;
    if (last) errors.push('lastTierOpen');
  });
  return errors;
}

/** The date day `n` (1-based) of the clock falls on. */
const dayDate = (c: ClockInput, n: number) => addDays(c.start, c.firstDayCounts ? n - 1 : n);

export function computeClock(c: ClockInput, asOf: string): ClockOutcome {
  const errors = validateClock(c);
  if (errors.length) return { ok: false, errors };

  const endUsed = c.end ?? asOf;
  const span = daysBetween(c.start, endUsed);
  const daysUsed = Math.max(0, span + (c.firstDayCounts ? 1 : 0));

  let from = c.freeDays + 1;
  let total = 0;
  let nextDayRate = 0;
  const rows: TierRow[] = c.tiers.map((t) => {
    const upTo = t.toDay ?? Infinity;
    const days = Math.max(0, Math.min(upTo, daysUsed) - from + 1);
    const row = { from, to: t.toDay, rate: t.rate, days, subtotal: days * t.rate };
    if (daysUsed + 1 >= from && daysUsed + 1 <= upTo) nextDayRate = t.rate;
    total += row.subtotal;
    from = upTo + 1;
    return row;
  });
  if (daysUsed + 1 <= c.freeDays) nextDayRate = 0;

  return {
    ok: true,
    endUsed,
    ongoing: c.end === null,
    daysUsed,
    freeDays: c.freeDays,
    freeDaysUsed: Math.min(daysUsed, c.freeDays),
    chargeableDays: Math.max(0, daysUsed - c.freeDays),
    lastFreeDate: c.freeDays > 0 ? dayDate(c, c.freeDays) : null,
    firstChargeDate: dayDate(c, c.freeDays + 1),
    rows,
    total,
    nextDayRate,
  };
}

/** What the clock has cost by the end of day `day` (1-based), from its rows: the day scrubber's running total. */
export function costUpTo(r: ClockResult, day: number): number {
  return r.rows.reduce((sum, row) => sum + row.rate * Math.max(0, Math.min(row.to ?? Infinity, day) - row.from + 1), 0);
}

/** The band a day falls in: -1 for a free day, otherwise the index of its row. */
export function bandOf(r: ClockResult, day: number): number {
  if (day <= r.freeDays) return -1;
  return r.rows.findIndex((row) => day >= row.from && day <= (row.to ?? Infinity));
}
