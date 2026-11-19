import { Plus, Trash2 } from 'lucide-react';
import React from 'react';
import type { ClockError } from '../engine/charges.ts';
import { type ClockForm, num } from '../form.ts';
import type { ClockId, Language, Strings } from '../i18n/translations.ts';
import { DateField } from './DateField.tsx';
import { btnQuiet, card, field, hint, labelCls } from './ui.ts';

interface Props {
  id: ClockId;
  form: ClockForm;
  onChange: (f: ClockForm) => void;
  errors: ClockError[];
  calendar: 'g' | 'j';
  lang: Language;
  t: Strings;
  currency: string;
}

/** One charge clock: its dates, free days and price bands. */
export const ClockCard: React.FC<Props> = ({ id, form, onChange, errors, calendar, lang, t, currency }) => {
  const set = (patch: Partial<ClockForm>) => onChange({ ...form, ...patch });
  const setTier = (i: number, patch: Partial<ClockForm['tiers'][number]>) =>
    set({ tiers: form.tiers.map((x, j) => (j === i ? { ...x, ...patch } : x)) });

  // The first day of each band, from the free days and the band before it ('…' while those are unreadable).
  const starts = form.tiers.reduce<number[]>((acc, _, i) => {
    const prev = i === 0 ? num(form.freeDays) : num(form.tiers[i - 1].toDay);
    return [...acc, Number.isInteger(prev) && prev >= 0 ? prev + 1 : NaN];
  }, []);
  const from = (i: number) => (Number.isNaN(starts[i]) ? '…' : String(starts[i]));

  // Errors show once the reader has started on this clock, not on an empty form.
  const started = form.start !== '' || form.freeDays !== '' || form.tiers.some((x) => x.rate !== '');

  return (
    <section className={`${card} p-4 sm:p-5 space-y-4`} aria-labelledby={`${id}-title`}>
      <div>
        <h3 id={`${id}-title`} className="text-base font-bold text-slate-900 dark:text-white">{t.clockTitle[id]}</h3>
        <p className={hint}>{t.clockHelp[id]}</p>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <DateField id={`${id}-start`} label={t.startLabel[id]} value={form.start} onChange={(v) => set({ start: v })} calendar={calendar} lang={lang} t={t} />
        <div className="space-y-1.5">
          <DateField id={`${id}-end`} label={t.endLabel[id]} value={form.end} onChange={(v) => set({ end: v })} calendar={calendar} lang={lang} t={t} disabled={form.stillOut} />
          <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
            <input type="checkbox" className="w-4 h-4 accent-sky-600" checked={form.stillOut} onChange={(e) => set({ stillOut: e.target.checked })} />
            {t.stillOut}
          </label>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-3 items-end">
        <div className="space-y-1">
          <label htmlFor={`${id}-free`} className={labelCls}>{t.freeDays}</label>
          <input id={`${id}-free`} inputMode="numeric" value={form.freeDays} onChange={(e) => set({ freeDays: e.target.value })} className={field} />
        </div>
        <label className="flex items-center gap-2 min-h-[44px] text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
          <input type="checkbox" className="w-4 h-4 accent-sky-600" checked={form.firstDayCounts} onChange={(e) => set({ firstDayCounts: e.target.checked })} />
          {t.firstDay}
        </label>
      </div>

      <fieldset className="space-y-2">
        <legend className={labelCls}>{t.bands}{currency ? ` (${currency})` : ''}</legend>
        {form.tiers.map((tier, i) => {
          const last = i === form.tiers.length - 1;
          return (
            <div key={i} className="flex flex-wrap items-center gap-2 rounded-xl p-2 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
              <span className="text-sm text-slate-600 dark:text-slate-300 min-w-[6.5rem]">
                {(last ? t.dayOnwards : t.daysRange).replace('{from}', from(i))}
              </span>
              {!last && (
                <input
                  aria-label={`${t.daysRange.replace('{from}', from(i))} …`}
                  inputMode="numeric"
                  value={tier.toDay}
                  onChange={(e) => setTier(i, { toDay: e.target.value })}
                  className={`${field} !w-20`}
                />
              )}
              <input
                aria-label={`${t.rate} ${t.perDay}`}
                inputMode="decimal"
                value={tier.rate}
                onChange={(e) => setTier(i, { rate: e.target.value })}
                className={`${field} !w-28`}
              />
              <span className={hint}>{t.perDay}</span>
              {form.tiers.length > 1 && (
                <button
                  type="button"
                  onClick={() => set({ tiers: form.tiers.filter((_, j) => j !== i) })}
                  className="ms-auto inline-flex items-center justify-center w-11 h-11 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                  aria-label={t.removeBand}
                  title={t.removeBand}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          );
        })}
        <button
          type="button"
          className={btnQuiet}
          // A new band goes before the open-ended last one.
          onClick={() => set({ tiers: [...form.tiers.slice(0, -1), { toDay: '', rate: '' }, form.tiers[form.tiers.length - 1]] })}
        >
          <Plus className="w-4 h-4" />
          {t.addBand}
        </button>
      </fieldset>

      {started && errors.length > 0 && (
        <ul className="text-sm text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 rounded-lg p-3 space-y-1" role="alert">
          {errors.map((e) => <li key={e}>{t.errors[e]}</li>)}
        </ul>
      )}
    </section>
  );
};
