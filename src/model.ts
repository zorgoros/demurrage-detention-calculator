// What the page shows, computed from the options: each option's clocks, totals, and its total in the report currency.
import { activeClocks, type ClockId, num, type Option, resolve, type Shipment, type Tariff, toClockInput } from './cases.ts';
import { type ClockOutcome, type ClockResult, computeClock } from './engine/charges.ts';
import { convert, type Rates } from './engine/money.ts';

export interface Computed {
  option: Option;
  shipment: Shipment;
  tariff: Tariff;
  units: number;
  clocks: { id: ClockId; outcome: ClockOutcome }[];
  /** Something typed in this option's clocks: until then it shows no errors and no row. */
  started: boolean;
  /** Per unit, in the tariff's currency; null until every clock is complete. */
  perUnit: number | null;
  total: number | null;
  /** total in the report currency; null when incomplete or a rate is missing. */
  converted: number | null;
}

export function compute(options: Option[], asOf: string, report: string, rates: Rates): Computed[] {
  return options.map((option) => {
    const { shipment, tariff } = resolve(options, option.id);
    const ids = activeClocks(shipment);
    const clocks = ids.map((id) => ({ id, outcome: computeClock(toClockInput(shipment.dates[id], tariff.clocks[id]), asOf) }));
    const started = ids.some((id) => shipment.dates[id].start !== '' || tariff.clocks[id].freeDays !== '' || tariff.clocks[id].tiers.some((x) => x.rate !== ''));
    const u = num(shipment.units);
    const units = Number.isInteger(u) && u >= 1 ? u : 1;
    const perUnit = clocks.every((c) => c.outcome.ok) ? clocks.reduce((s, c) => s + (c.outcome as ClockResult).total, 0) : null;
    const total = perUnit === null ? null : perUnit * units;
    const converted = total === null ? null : convert(total, tariff.currency, report, rates);
    return { option, shipment, tariff, units, clocks, started, perUnit, total, converted };
  });
}

/** One day of the selected option's timeline, clocks one after another: which clock, which of its days, and the cost so far. */
export interface Phase {
  id: ClockId;
  result: ClockResult;
}
export const phasesOf = (c: Computed): Phase[] =>
  c.clocks.filter((x): x is { id: ClockId; outcome: ClockResult } => x.outcome.ok).map((x) => ({ id: x.id, result: x.outcome }));
export const daysOf = (phases: Phase[]) => phases.reduce((s, p) => s + p.result.daysUsed, 0);
