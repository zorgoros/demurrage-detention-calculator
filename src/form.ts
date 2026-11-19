import { addDays, todayIso } from './engine/calendar.ts';
import type { ClockInput } from './engine/charges.ts';
import type { ClockId } from './i18n/translations.ts';

/** What the fields hold, as typed. Numbers stay text until parsed, so a half-typed value never jumps. */
export interface ClockForm {
  start: string;
  end: string; // '' with stillOut: count to today
  stillOut: boolean;
  firstDayCounts: boolean;
  freeDays: string;
  tiers: { toDay: string; rate: string }[]; // the last one has no end
}

export type Equipment = 'container' | 'wagon';
export type Mode = 'separate' | 'combined';

export const activeClocks = (equipment: Equipment, mode: Mode): ClockId[] =>
  equipment === 'wagon' ? ['wagon'] : mode === 'combined' ? ['combined'] : ['demurrage', 'detention'];

/** Persian and Arabic-Indic digits and the Persian decimal mark, typed on a Persian keyboard, read as plain numbers. */
export function num(s: string): number {
  const ascii = s
    .trim()
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[٫,]/g, '.');
  return ascii === '' ? NaN : Number(ascii);
}

export const toClockInput = (f: ClockForm): ClockInput => ({
  start: f.start,
  end: f.stillOut ? null : f.end,
  firstDayCounts: f.firstDayCounts,
  freeDays: num(f.freeDays),
  tiers: f.tiers.map((t, i) => ({ toDay: i === f.tiers.length - 1 ? null : num(t.toDay), rate: num(t.rate) })),
});

const blank = (): ClockForm => ({
  start: '',
  end: '',
  stillOut: false,
  firstDayCounts: true,
  freeDays: '',
  tiers: [{ toDay: '', rate: '' }],
});

export const emptyForms = (): Record<ClockId, ClockForm> => ({
  demurrage: blank(),
  detention: blank(),
  combined: blank(),
  wagon: blank(),
});

/** An illustrative case near today, so the "still out" path shows too. Not any carrier's tariff. */
export function exampleForms(): Record<ClockId, ClockForm> {
  const today = todayIso();
  const discharged = addDays(today, -16);
  const gateOut = addDays(discharged, 9);
  return {
    demurrage: {
      start: discharged, end: gateOut, stillOut: false, firstDayCounts: true, freeDays: '5',
      tiers: [{ toDay: '10', rate: '30' }, { toDay: '', rate: '60' }],
    },
    detention: {
      start: gateOut, end: '', stillOut: true, firstDayCounts: true, freeDays: '7',
      tiers: [{ toDay: '14', rate: '20' }, { toDay: '', rate: '40' }],
    },
    combined: {
      start: discharged, end: '', stillOut: true, firstDayCounts: true, freeDays: '10',
      tiers: [{ toDay: '17', rate: '35' }, { toDay: '', rate: '70' }],
    },
    wagon: {
      start: addDays(today, -6), end: '', stillOut: true, firstDayCounts: true, freeDays: '2',
      tiers: [{ toDay: '5', rate: '25' }, { toDay: '', rate: '50' }],
    },
  };
}
