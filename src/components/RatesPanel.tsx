import React from 'react';
import { num } from '../cases.ts';
import type { Rates } from '../engine/money.ts';
import type { Fmt } from '../format.ts';
import { TERMS } from '../i18n/terms.ts';
import { fill, type Language, type Strings } from '../i18n/translations.ts';
import { Term } from './Term.tsx';

export const COMMON = ['USD', 'EUR', 'CNY', 'RUB', 'IRR', 'AED', 'TRY', 'KZT'];

interface Props {
  report: string;
  onReport: (c: string) => void;
  inUse: string[];
  online: Rates | null;
  status: 'loading' | 'ok' | 'failed';
  updated: string;
  own: Record<string, string>;
  onOwn: (cur: string, text: string) => void;
  lang: Language;
  t: Strings;
  f: Fmt;
}

/** The report currency, the day's online rates, and the reader's own rate for any currency in use. */
export const RatesPanel: React.FC<Props> = ({ report, onReport, inUse, online, status, updated, own, onOwn, lang, t, f }) => {
  const list = [...new Set([report, ...inUse])].filter((c) => /^[A-Z]{3}$/.test(c) && c !== 'USD');
  return (
    <>
      <label className="field" htmlFor="report"><span><Term id="report" lang={lang}>{t.reportCurrency}</Term></span><small>{t.reportHint}</small></label>
      <select id="report" value={report} onChange={(e) => onReport(e.target.value)}>
        {[...new Set([...COMMON, ...inUse])].filter((c) => /^[A-Z]{3}$/.test(c)).map((c) => <option key={c} value={c}>{c}</option>)}
      </select>
      <p className="hint" role="status">
        {status === 'loading' ? t.ratesLoading : status === 'failed' ? t.ratesFailed : fill(t.ratesOnline, { date: updated })}{' '}
        <Term id="ownRate" lang={lang}>{TERMS[lang].items.ownRate.name}</Term>
      </p>
      {list.length > 0 && (
        <ul className="rates">
          {list.map((c) => {
            const mine = own[c] !== undefined && own[c] !== '' && num(own[c]) > 0;
            const has = mine || !!online?.[c];
            return (
              <li key={c}>
                <label htmlFor={`rate-${c}`}>{fill(t.rateLabel, { cur: c })}</label>
                <input id={`rate-${c}`} inputMode="decimal" value={own[c] ?? ''} placeholder={online?.[c] ? f.number(online[c], 4) : ''} onChange={(e) => onOwn(c, e.target.value)} />
                <span className={`chip ${mine ? 'warn' : has ? 'ok' : 'bad'}`}>{mine ? t.rateOwn : has ? t.rateOnline : t.rateMissing}</span>
                {c === 'IRR' && <small className="rate-note">{t.irrNote}</small>}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
};
