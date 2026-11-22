import React from 'react';
import { activeClocks, type ClockId, num, type Shipment, type Tariff } from '../cases.ts';
import type { ClockError } from '../engine/charges.ts';
import { fill, type Language, type Strings } from '../i18n/translations.ts';
import { DateField } from './DateField.tsx';
import { Term } from './Term.tsx';
import { type TermId, TERMS } from '../i18n/terms.ts';

interface Common {
  lang: Language;
  t: Strings;
  errors: Partial<Record<ClockId, ClockError[]>>;
}

const Errors: React.FC<{ list?: ClockError[]; t: Strings }> = ({ list, t }) =>
  list && list.length ? (
    <ul className="errs" role="alert">
      {list.map((e) => <li key={e}>{t.errors[e]}</li>)}
    </ul>
  ) : null;

/** What moves and when: equipment, how the tariff counts, units, and each clock's dates. */
export const ShipmentFields: React.FC<Common & { s: Shipment; onChange: (s: Shipment) => void; calendar: 'g' | 'j'; onCalendar: (c: 'g' | 'j') => void; uid: string }> = ({
  s, onChange, calendar, onCalendar, lang, t, errors, uid,
}) => {
  const set = (patch: Partial<Shipment>) => onChange({ ...s, ...patch });
  const setDates = (id: ClockId, patch: Partial<Shipment['dates'][ClockId]>) => set({ dates: { ...s.dates, [id]: { ...s.dates[id], ...patch } } });
  // Gate-out ends demurrage and starts detention; the empty return ends detention: those labels explain themselves.
  const dateLabel = (id: ClockId, which: 'start' | 'end') => {
    const text = which === 'start' ? t.startLabel[id] : t.endLabel[id];
    const term: TermId | null =
      (id === 'detention' && which === 'start') || (id === 'demurrage' && which === 'end') ? 'gateOut'
      : which === 'end' && (id === 'detention' || id === 'combined') ? 'emptyReturn' : null;
    return term ? <Term id={term} lang={lang}>{text}</Term> : text;
  };
  return (
    <>
      <div className="choice" role="radiogroup" aria-label={t.equipment}>
        {(['container', 'wagon'] as const).map((e) => (
          <label key={e}>
            <input type="radio" name={`${uid}-eq`} checked={s.equipment === e} onChange={() => set({ equipment: e })} />
            <span><b>{t[e]}</b> {e === 'container' ? t.containerHint : t.wagonHint}</span>
          </label>
        ))}
      </div>
      {s.equipment === 'container' && (
        <div className="choice" role="radiogroup" aria-label={t.mode}>
          {(['separate', 'combined'] as const).map((m) => (
            <label key={m}>
              <input type="radio" name={`${uid}-mode`} checked={s.mode === m} onChange={() => set({ mode: m })} />
              <span><b>{m === 'combined' ? <Term id="combined" lang={lang}>{t[m]}</Term> : t[m]}</b> {m === 'separate' ? t.separateHint : t.combinedHint}</span>
            </label>
          ))}
        </div>
      )}
      <label className="field" htmlFor={`${uid}-units`}><span>{t.units}</span><small>{t.unitsHint}</small></label>
      <input id={`${uid}-units`} inputMode="numeric" value={s.units} onChange={(e) => set({ units: e.target.value })} aria-invalid={!(num(s.units) >= 1 && Number.isInteger(num(s.units)))} />

      <div className="cal" role="group" aria-label={t.datesIn}>
        <button type="button" aria-pressed={calendar === 'j'} onClick={() => onCalendar('j')}>{t.persianCal}</button>
        <button type="button" aria-pressed={calendar === 'g'} onClick={() => onCalendar('g')}>{t.gregorianCal}</button>
      </div>

      {activeClocks(s).map((id) => (
        <div className="clock" key={id}>
          <p className="clock-title"><Term id={id as TermId} lang={lang}>{t.clockTitle[id]}</Term></p>
          <p className="hint">{t.clockHelp[id]}</p>
          <div className="two">
            <DateField id={`${uid}-${id}-start`} label={dateLabel(id, 'start')} value={s.dates[id].start} onChange={(v) => setDates(id, { start: v })} calendar={calendar} lang={lang} t={t} />
            <DateField id={`${uid}-${id}-end`} label={dateLabel(id, 'end')} value={s.dates[id].end} onChange={(v) => setDates(id, { end: v })} calendar={calendar} lang={lang} t={t} disabled={s.dates[id].stillOut} />
          </div>
          <label className="check">
            <input type="checkbox" checked={s.dates[id].stillOut} onChange={(e) => setDates(id, { stillOut: e.target.checked })} />
            <span>{t.stillOut}</span>
          </label>
          <Errors list={errors[id]?.filter((e) => e === 'start' || e === 'end' || e === 'endBeforeStart')} t={t} />
        </div>
      ))}
    </>
  );
};

/** What it costs: the billing currency and, for each clock the shipment uses, the free days and the bands. */
export const TariffFields: React.FC<Common & { tariff: Tariff; onChange: (t: Tariff) => void; clocks: ClockId[]; uid: string }> = ({
  tariff, onChange, clocks, lang, t, errors, uid,
}) => {
  const setClock = (id: ClockId, patch: Partial<Tariff['clocks'][ClockId]>) =>
    onChange({ ...tariff, clocks: { ...tariff.clocks, [id]: { ...tariff.clocks[id], ...patch } } });
  return (
    <>
      <label className="field" htmlFor={`${uid}-cur`}><span><Term id="billing" lang={lang}>{t.currency}</Term></span><small>{t.currencyHint} <Term id="codes" lang={lang}>{TERMS[lang].items.codes.name}</Term></small></label>
      <input id={`${uid}-cur`} value={tariff.currency} maxLength={3} autoCapitalize="characters" list="currencies"
        onChange={(e) => onChange({ ...tariff, currency: e.target.value.toUpperCase().replace(/[^A-Z]/g, '') })} aria-invalid={!/^[A-Z]{3}$/.test(tariff.currency)} />
      {clocks.map((id) => {
        const c = tariff.clocks[id];
        // The first day of each band, from the free days and the band before it ('…' while those are unreadable).
        const starts = c.tiers.map((_, i) => {
          const prev = i === 0 ? num(c.freeDays) : num(c.tiers[i - 1].toDay);
          return Number.isInteger(prev) && prev >= 0 ? String(prev + 1) : '…';
        });
        const setTier = (i: number, patch: Partial<(typeof c.tiers)[number]>) => setClock(id, { tiers: c.tiers.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
        return (
          <div className="clock" key={id}>
            <p className="clock-title"><Term id={id as TermId} lang={lang}>{t.clockTitle[id]}</Term></p>
            <div className="two">
              <div>
                <label className="field" htmlFor={`${uid}-${id}-free`}><span><Term id="freeDays" lang={lang}>{t.freeDays}</Term></span></label>
                <input id={`${uid}-${id}-free`} inputMode="numeric" value={c.freeDays} onChange={(e) => setClock(id, { freeDays: e.target.value })} />
              </div>
              <label className="check">
                <input type="checkbox" checked={c.firstDayCounts} onChange={(e) => setClock(id, { firstDayCounts: e.target.checked })} />
                <span>{t.firstDay}</span>
              </label>
            </div>
            <p className="field"><span><Term id="band" lang={lang}>{t.bands}</Term></span></p>
            <ol className="bands">
              {c.tiers.map((tier, i) => {
                const last = i === c.tiers.length - 1;
                return (
                  <li key={i}>
                    <span className="band-days">{fill(last ? t.dayOnwards : t.daysRange, { from: starts[i] })}</span>
                    {!last && (
                      <input className="band-to" inputMode="numeric" value={tier.toDay} aria-label={fill(t.lastDayOf, { from: starts[i] })} onChange={(e) => setTier(i, { toDay: e.target.value })} />
                    )}
                    <input className="band-rate" inputMode="decimal" value={tier.rate} aria-label={`${t.rateOf}, ${fill(last ? t.dayOnwards : t.daysRange, { from: starts[i] })}`} onChange={(e) => setTier(i, { rate: e.target.value })} />
                    <span className="band-unit">{tariff.currency} {t.perDay}</span>
                    {c.tiers.length > 1 && (
                      <button type="button" className="band-x" aria-label={t.removeBand} title={t.removeBand} onClick={() => setClock(id, { tiers: c.tiers.filter((_, j) => j !== i) })}>×</button>
                    )}
                  </li>
                );
              })}
            </ol>
            <div className="actions">
              {/* A new band goes before the open-ended last one. */}
              <button type="button" onClick={() => setClock(id, { tiers: [...c.tiers.slice(0, -1), { toDay: '', rate: '' }, c.tiers[c.tiers.length - 1]] })}>{t.addBand}</button>
            </div>
            <Errors list={errors[id]?.filter((e) => !(e === 'start' || e === 'end' || e === 'endBeforeStart'))} t={t} />
          </div>
        );
      })}
    </>
  );
};
