import React, { useEffect, useRef, useState } from 'react';
import { gregorian, isRealDate, jalali, PERSIAN_MONTHS_EN, PERSIAN_MONTHS_FA } from '../engine/calendar.ts';
import type { Language, Strings } from '../i18n/translations.ts';

interface Props {
  id: string;
  label: React.ReactNode;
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

/** A date in either calendar, in the site's form styles. The value is always an ISO Gregorian date ('' when unset or impossible). */
export const DateField: React.FC<Props> = ({ id, label, value, onChange, calendar, lang, t, disabled }) => {
  const [parts, setParts] = useState(() => partsOf(value));
  const [missing, setMissing] = useState(false);
  const emitted = useRef(value);

  const emit = (iso: string) => {
    emitted.current = iso;
    onChange(iso);
  };

  // A value set from outside (example, another option, the other calendar) refills the Persian selects; the '' this field
  // sends while the selects are half filled does not clear them. Start over remounts the form, which clears everything.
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
    <div className="date-field">
      {calendar === 'g' ? (
        <>
          <label className="field" htmlFor={id}><span>{label}</span></label>
          <input
            id={id}
            type="date"
            min="2015-01-01"
            max="2040-12-31"
            value={value}
            disabled={disabled}
            onChange={(e) => {
              emit(e.target.value);
              setParts(partsOf(e.target.value)); // ready if the reader switches to the Persian calendar
            }}
          />
        </>
      ) : (
        <>
          <p className="field" id={`${id}-label`}><span>{label}</span></p>
          <div className="jdate" role="group" aria-labelledby={`${id}-label`}>
            <label><span>{t.day}</span>
              <select value={parts[2]} disabled={disabled} aria-invalid={missing} onChange={(e) => pick(2, e.target.value)}>
                <option value="">{t.day}</option>
                {Array.from({ length: 31 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
              </select>
            </label>
            <label><span>{t.month}</span>
              <select value={parts[1]} disabled={disabled} aria-invalid={missing} onChange={(e) => pick(1, e.target.value)}>
                <option value="">{t.month}</option>
                {months.map((m, i) => <option key={m} value={i + 1}>{`${i + 1} ${m}`}</option>)}
              </select>
            </label>
            <label><span>{t.year}</span>
              <select value={parts[0]} disabled={disabled} aria-invalid={missing} onChange={(e) => pick(0, e.target.value)}>
                <option value="">{t.year}</option>
                {YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
            </label>
          </div>
          {missing && <p className="err">{t.persianDayMissing}</p>}
        </>
      )}
    </div>
  );
};
