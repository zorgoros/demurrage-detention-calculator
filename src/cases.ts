// The options the reader compares. Each option has a shipment (what moves and when) and a tariff (what it costs).
// Either part can follow another option's part live ("same as A"): one shipment under several tariffs, or one tariff for
// several shipments. A part only ever links to an option whose same part is its own, so links never chain or loop.
import { addDays } from './engine/calendar.ts';
import type { ClockInput } from './engine/charges.ts';

export type ClockId = 'demurrage' | 'detention' | 'combined' | 'wagon';
export type Equipment = 'container' | 'wagon';
export type Mode = 'separate' | 'combined';
export type Part = 'shipment' | 'tariff';
export const CLOCKS: ClockId[] = ['demurrage', 'detention', 'combined', 'wagon'];

/** Field text as typed: numbers stay text until parsed, so a half-typed value never jumps. */
export interface ClockDates {
  start: string;
  end: string; // '' with stillOut: count to today
  stillOut: boolean;
}
export interface ClockTariff {
  firstDayCounts: boolean;
  freeDays: string;
  tiers: { toDay: string; rate: string }[]; // the last one has no end
}
export interface Shipment {
  equipment: Equipment;
  mode: Mode;
  units: string;
  dates: Record<ClockId, ClockDates>;
}
export interface Tariff {
  currency: string;
  clocks: Record<ClockId, ClockTariff>;
}
export interface Option {
  id: string;
  name: string;
  shipment: Shipment;
  tariff: Tariff;
  shipmentFrom: string | null;
  tariffFrom: string | null;
}

const fromKey = (part: Part): 'shipmentFrom' | 'tariffFrom' => (part === 'shipment' ? 'shipmentFrom' : 'tariffFrom');

export const activeClocks = (s: Pick<Shipment, 'equipment' | 'mode'>): ClockId[] =>
  s.equipment === 'wagon' ? ['wagon'] : s.mode === 'combined' ? ['combined'] : ['demurrage', 'detention'];

/** Persian and Arabic-Indic digits and the Persian decimal mark, typed on a Persian keyboard, read as plain numbers. */
export function num(s: string): number {
  const ascii = s
    .trim()
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[٫,]/g, '.')
    .replace(/[\s  ]/g, '');
  return ascii === '' ? NaN : Number(ascii);
}

export const toClockInput = (d: ClockDates, t: ClockTariff): ClockInput => ({
  start: d.start,
  end: d.stillOut ? null : d.end,
  firstDayCounts: t.firstDayCounts,
  freeDays: num(t.freeDays),
  tiers: t.tiers.map((x, i) => ({ toDay: i === t.tiers.length - 1 ? null : num(x.toDay), rate: num(x.rate) })),
});

const each = <T,>(make: () => T) => Object.fromEntries(CLOCKS.map((c) => [c, make()])) as Record<ClockId, T>;
export const blankShipment = (): Shipment => ({
  equipment: 'container',
  mode: 'separate',
  units: '1',
  dates: each(() => ({ start: '', end: '', stillOut: false })),
});
export const blankTariff = (currency = 'USD'): Tariff => ({
  currency,
  clocks: each(() => ({ firstDayCounts: true, freeDays: '', tiers: [{ toDay: '', rate: '' }] })),
});

let seq = 0;
export const newId = () => `o${++seq}-${Date.now().toString(36)}`;
export const blankOption = (name: string): Option => ({
  id: newId(), name, shipment: blankShipment(), tariff: blankTariff(), shipmentFrom: null, tariffFrom: null,
});

/** The shipment and tariff an option uses, following its links (never more than one step, by construction). */
export function resolve(options: Option[], id: string): { shipment: Shipment; tariff: Tariff } {
  const byId = new Map(options.map((o) => [o.id, o]));
  const follow = (part: Part) => {
    let o = byId.get(id);
    for (let i = 0; o && o[fromKey(part)] && i < options.length; i++) o = byId.get(o[fromKey(part)]!) ?? o;
    return o;
  };
  const self = byId.get(id);
  if (!self) throw new RangeError(`No option ${id}`);
  return { shipment: (follow('shipment') ?? self).shipment, tariff: (follow('tariff') ?? self).tariff };
}

/** Options this one's part may follow: another option whose same part is its own. None while others follow this part. */
export function linkTargets(options: Option[], id: string, part: Part): Option[] {
  if (options.some((o) => o[fromKey(part)] === id)) return [];
  return options.filter((o) => o.id !== id && o[fromKey(part)] === null);
}

/** Make a part follow another option, or (target null) take a copy of what it showed and keep it as its own. */
export function setLink(options: Option[], id: string, part: Part, target: string | null): Option[] {
  if (target !== null && !linkTargets(options, id, part).some((o) => o.id === target)) return options;
  const shown = resolve(options, id)[part];
  return options.map((o) =>
    o.id !== id ? o : { ...o, [fromKey(part)]: target, [part]: target === null ? structuredClone(shown) : o[part] },
  );
}

/** Remove an option. Options that followed it keep a copy of what they showed, so nothing they show changes. */
export function removeOption(options: Option[], id: string): Option[] {
  let out = options;
  for (const part of ['shipment', 'tariff'] as Part[])
    for (const o of out) if (o[fromKey(part)] === id) out = setLink(out, o.id, part, null);
  return out.filter((o) => o.id !== id);
}

/** A copy of an option with its own shipment and tariff (as they show now) and no links. */
export function duplicate(options: Option[], id: string, name: string): Option {
  const r = resolve(options, id);
  return { id: newId(), name, shipment: structuredClone(r.shipment), tariff: structuredClone(r.tariff), shipmentFrom: null, tariffFrom: null };
}

/** The example: one shipment under two invented tariffs, and a second shipment under the first tariff. Not real rates. */
export function exampleOptions(today: string, names: [string, string, string]): Option[] {
  const discharged = addDays(today, -16);
  const gateOut = addDays(discharged, 9);
  const a: Option = { ...blankOption(names[0]) };
  a.shipment = {
    equipment: 'container',
    mode: 'separate',
    units: '2',
    dates: {
      ...blankShipment().dates,
      demurrage: { start: discharged, end: gateOut, stillOut: false },
      detention: { start: gateOut, end: '', stillOut: true },
      combined: { start: discharged, end: '', stillOut: true },
      wagon: { start: addDays(today, -6), end: '', stillOut: true },
    },
  };
  a.tariff = {
    currency: 'USD',
    clocks: {
      demurrage: { firstDayCounts: true, freeDays: '5', tiers: [{ toDay: '10', rate: '30' }, { toDay: '', rate: '60' }] },
      detention: { firstDayCounts: true, freeDays: '7', tiers: [{ toDay: '14', rate: '20' }, { toDay: '', rate: '40' }] },
      combined: { firstDayCounts: true, freeDays: '10', tiers: [{ toDay: '17', rate: '35' }, { toDay: '', rate: '70' }] },
      wagon: { firstDayCounts: true, freeDays: '2', tiers: [{ toDay: '5', rate: '25' }, { toDay: '', rate: '50' }] },
    },
  };
  const b: Option = { ...blankOption(names[1]), shipmentFrom: a.id };
  b.tariff = {
    currency: 'EUR',
    clocks: {
      ...structuredClone(a.tariff.clocks),
      demurrage: { firstDayCounts: true, freeDays: '7', tiers: [{ toDay: '14', rate: '40' }, { toDay: '', rate: '75' }] },
      detention: { firstDayCounts: true, freeDays: '4', tiers: [{ toDay: '10', rate: '25' }, { toDay: '', rate: '45' }] },
    },
  };
  const c: Option = { ...blankOption(names[2]), tariffFrom: a.id };
  c.shipment = { ...structuredClone(a.shipment), units: '1', dates: { ...structuredClone(a.shipment.dates), demurrage: { start: addDays(today, -12), end: addDays(today, -3), stillOut: false }, detention: { start: addDays(today, -3), end: '', stillOut: true } } };
  return [a, b, c];
}
