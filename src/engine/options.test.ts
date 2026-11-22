import assert from 'node:assert/strict';
import { test } from 'node:test';
import { blankOption, duplicate, exampleOptions, linkTargets, removeOption, resolve, setLink } from '../cases.ts';
import { bandOf, computeClock, costUpTo } from './charges.ts';
import { convert, mergeRates, parseRatesResponse } from './money.ts';

const trio = () => exampleOptions('2026-11-22', ['A', 'B', 'C']);

test('a linked part follows its source live', () => {
  const [a, b, c] = trio();
  assert.equal(resolve([a, b, c], b.id).shipment, a.shipment);
  assert.equal(resolve([a, b, c], b.id).tariff, b.tariff);
  assert.equal(resolve([a, b, c], c.id).tariff, a.tariff);
  const moved = { ...a, shipment: { ...a.shipment, units: '9' } };
  assert.equal(resolve([moved, b, c], b.id).shipment.units, '9');
});

test('links never chain: a followed part cannot follow, and only own parts can be followed', () => {
  const [a, b, c] = trio();
  const all = [a, b, c];
  assert.deepEqual(linkTargets(all, a.id, 'shipment'), []); // B follows A's shipment
  assert.deepEqual(linkTargets(all, c.id, 'shipment').map((o) => o.id), [a.id]); // B's shipment is not its own
  assert.equal(setLink(all, c.id, 'shipment', b.id), all); // refused
});

test('unlinking keeps a copy of what was shown, then stops following', () => {
  const [a, b, c] = trio();
  const all = setLink([a, b, c], b.id, 'shipment', null);
  const bNow = all.find((o) => o.id === b.id)!;
  assert.equal(bNow.shipmentFrom, null);
  assert.deepEqual(bNow.shipment, a.shipment);
  assert.notEqual(bNow.shipment, a.shipment);
});

test('removing a source leaves its followers with copies; duplicating drops links', () => {
  const [a, b, c] = trio();
  const left = removeOption([a, b, c], a.id);
  assert.equal(left.length, 2);
  assert.ok(left.every((o) => o.shipmentFrom === null && o.tariffFrom === null));
  assert.deepEqual(left[0].shipment, a.shipment);
  const d = duplicate([a, b, c], b.id, 'D');
  assert.equal(d.shipmentFrom, null);
  assert.deepEqual(d.shipment, a.shipment);
  assert.ok(blankOption('E').id !== d.id);
});

test('running cost and band by day match the totals', () => {
  const r = computeClock({ start: '2026-11-01', end: '2026-11-20', firstDayCounts: true, freeDays: 7, tiers: [{ toDay: 12, rate: 25 }, { toDay: 17, rate: 50 }, { toDay: null, rate: 80 }] }, '2026-12-31');
  assert.ok(r.ok);
  assert.equal(costUpTo(r, 7), 0);
  assert.equal(costUpTo(r, 9), 50);
  assert.equal(costUpTo(r, 20), r.total);
  assert.deepEqual([bandOf(r, 7), bandOf(r, 8), bandOf(r, 13), bandOf(r, 30)], [-1, 0, 1, 2]);
});

test('conversion goes through USD, own rates win, unknown rates give null', () => {
  const online = { USD: 1, EUR: 0.9, IRR: 1_000_000 };
  assert.equal(convert(90, 'EUR', 'USD', online), 100);
  const rates = mergeRates(online, { IRR: 1_200_000, XXX: -1 });
  assert.equal(convert(1, 'USD', 'IRR', rates), 1_200_000);
  assert.equal(rates.XXX, undefined);
  assert.equal(convert(5, 'EUR', 'KZT', rates), null);
  assert.equal(convert(5, 'KZT', 'KZT', rates), 5);
});

test('a rates response is used only when it is well formed', () => {
  assert.equal(parseRatesResponse({ result: 'error' }), null);
  assert.equal(parseRatesResponse({ result: 'success', rates: { EUR: 0.9 } }), null); // no USD
  const ok = parseRatesResponse({ result: 'success', time_last_update_utc: 'x', rates: { USD: 1, EUR: 0.9, bad: 2, IRR: 'a' } });
  assert.deepEqual(ok, { rates: { USD: 1, EUR: 0.9 }, updated: 'x' });
});
