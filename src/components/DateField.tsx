import React, { useEffect, useRef, useState } from 'react';
import { gregorian, isRealDate, jalali, PERSIAN_MONTHS_EN, PERSIAN_MONTHS_FA } from '../engine/calendar.ts';
import type { Language, Strings } from '../i18n/translations.ts';
import { field, labelCls } from './ui.ts';

interface Props {
  id: string;
  label: string;
  value: string;
  onChange: (iso: string) => void;
  calendar: 'g' | 'j';
  lang: Language;
  t: Strings;
  disabled?: boolean;
}

const partsOf = (iso: string): [string, string, string] =>
  isRealDate(iso) ? (jalali(iso).map(String) as [string, string, string]) : ['', '', ''];

const YEARS = Array.from({ length: 21 }, (_, i) => 1395 + i); // 2016 to 2037

/** A date in either calendar. The value is always an ISO Gregorian date ('' when unset or impossible). */
export const DateField: React.FC<Props> = ({ id, label, value, onChange, calendar, lang, t, disabled }) => {
  const [parts, setParts] = useState(() => partsOf(value));
  const [missing, setMissing] = useState(false);
  const emitted = useRef(value);

  const emit = (iso: string) => {
    emitted.current = iso;
    onChange(iso);
  };

  // A value set from outside (example, start over, the Gregorian field) refills the Persian selects;
  // the '' this field sends while the selects are half filled does not clear them.
  useEffect(() => {
    if (value === emitted.current) return;
    emitted.current = value;
    setMissing(false);
    setParts(partsOf(value));
  }, [value]);

  const pick = (i: 0 | 1 | 2, v: string) => {
    const next = [...parts] as [string, string, string];
    next[i] = v;
    setParts(next);
    const iso = next.every((x) => x) ? gregorian(+next[0], +next[1], +next[2]) : '';
    setMissing(iso === null);
    emit(iso ?? '');
  };

  const months = lang === 'fa' ? PERSIAN_MONTHS_FA : PERSIAN_MONTHS_EN;

  return (
    <div className="space-y-1">
      <label htmlFor={calendar === 'g' ? id : `${id}-d`} className={labelCls}>{label}</label>
      {calendar === 'g' ? (
        <input
          id={id}
          type="date"
          min="2015-01-01"
          max="2040-12-31"
          value={value}
          disabled={disabled}
          onChange={(e) => {
            emit(e.target.value);
            setParts(partsOf(e.target.value)); // ready if the reader switches to Persian
          }}
          className={field}
        />
      ) : (
        <div className="grid grid-cols-[1fr_1.6fr_1.2fr] gap-1.5" role="group" aria-label={label}>
          <select id={`${id}-d`} aria-label={t.day} value={parts[2]} disabled={disabled} onChange={(e) => pick(2, e.target.value)} className={field}>
            <option value="">{t.day}</option>
            {Array.from({ length: 31 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
          </select>
          <select aria-label={t.month} value={parts[1]} disabled={disabled} onChange={(e) => pick(1, e.target.value)} className={field}>
            <option value="">{t.month}</option>
            {months.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
          </select>
          <select aria-label={t.year} value={parts[0]} disabled={disabled} onChange={(e) => pick(0, e.target.value)} className={field}>
            <option value="">{t.year}</option>
            {YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
      )}
      {calendar === 'j' && missing && <p className="text-xs text-rose-600 dark:text-rose-400">{t.persianDayMissing}</p>}
    </div>
  );
};
