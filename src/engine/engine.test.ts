import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bothCalendars, gregorian, jalali } from './calendar.ts';
import { type ClockInput, computeClock, validateClock } from './charges.ts';

// 7 days free, days 8–12 at 25, 13–17 at 50, 18 on at 80.
const tariff = { freeDays: 7, tiers: [{ toDay: 12, rate: 25 }, { toDay: 17, rate: 50 }, { toDay: null, rate: 80 }] };
const clock = (over: Partial<ClockInput> = {}): ClockInput => ({ start: '2026-11-01', end: '2026-11-20', firstDayCounts: true, ...tariff, ...over });

test('hand-checked case: 20 days = 5×25 + 5×50 + 3×80 = 615', () => {
  const r = computeClock(clock(), '2026-12-31');
  assert.ok(r.ok);
  assert.equal(r.daysUsed, 20);
  assert.equal(r.chargeableDays, 13);
  assert.deepEqual(r.rows.map((x) => [x.from, x.to, x.days, x.subtotal]), [[8, 12, 5, 125], [13, 17, 5, 250], [18, null, 3, 240]]);
  assert.equal(r.total, 615);
  assert.equal(r.lastFreeDate, '2026-11-07');
  assert.equal(r.firstChargeDate, '2026-11-08');
});

test('returned inside free time costs nothing', () => {
  const r = computeClock(clock({ end: '2026-11-07' }), '2026-12-31');
  assert.ok(r.ok);
  assert.equal(r.total, 0);
  assert.equal(r.chargeableDays, 0);
});

test('end equal to start is one day when the first day counts, zero otherwise', () => {
  const a = computeClock(clock({ end: '2026-11-01' }), '2026-12-31');
  const b = computeClock(clock({ end: '2026-11-01', firstDayCounts: false }), '2026-12-31');
  assert.ok(a.ok && b.ok);
  assert.equal(a.daysUsed, 1);
  assert.equal(b.daysUsed, 0);
});

test('first day not counted shifts every date by one', () => {
  const r = computeClock(clock({ firstDayCounts: false }), '2026-12-31');
  assert.ok(r.ok);
  assert.equal(r.daysUsed, 19);
  assert.equal(r.lastFreeDate, '2026-11-08');
  assert.equal(r.total, 125 + 250 + 2 * 80);
});

test('no end date counts to the as-of day and gives the next day rate', () => {
  const r = computeClock(clock({ end: null }), '2026-11-10');
  assert.ok(r.ok);
  assert.equal(r.ongoing, true);
  assert.equal(r.daysUsed, 10);
  assert.equal(r.total, 3 * 25);
  assert.equal(r.nextDayRate, 25);
  const early = computeClock(clock({ end: null }), '2026-11-03');
  assert.ok(early.ok);
  assert.equal(early.nextDayRate, 0);
  const late = computeClock(clock({ end: null }), '2026-11-30');
  assert.ok(late.ok);
  assert.equal(late.nextDayRate, 80);
});

test('bad input returns reasons instead of throwing', () => {
  assert.deepEqual(validateClock(clock({ end: '2026-10-31' })), ['endBeforeStart']);
  assert.deepEqual(validateClock(clock({ start: '2026-02-30' })), ['start']);
  assert.deepEqual(validateClock(clock({ freeDays: -1 })), ['freeDays']);
  assert.deepEqual(validateClock(clock({ tiers: [] })), ['noTiers']);
  assert.deepEqual(validateClock(clock({ tiers: [{ toDay: 5, rate: 10 }, { toDay: null, rate: 20 }] })), ['tierOrder']);
  assert.deepEqual(validateClock(clock({ tiers: [{ toDay: 12, rate: 10 }] })), ['lastTierOpen']);
  assert.deepEqual(validateClock(clock({ tiers: [{ toDay: null, rate: -5 }] })), ['tierRate']);
  assert.deepEqual(validateClock(clock({ tiers: [{ toDay: null, rate: 1 }, { toDay: null, rate: 2 }] })), ['tierOrder']);
});

test('Persian calendar round trip, including 30 Esfand only in a leap year', () => {
  assert.deepEqual(jalali('2026-11-20'), [1405, 8, 29]);
  assert.equal(gregorian(1405, 8, 29), '2026-11-20');
  assert.equal(gregorian(1403, 12, 30), '2025-03-20'); // 1403 is a leap year
  assert.equal(gregorian(1404, 12, 30), null); // 1404 is not
  assert.equal(gregorian(1405, 7, 31), null); // Mehr has 30 days
  assert.equal(bothCalendars('2026-11-20', 'en'), '20 Nov 2026 (29 Aban 1405)');
});
