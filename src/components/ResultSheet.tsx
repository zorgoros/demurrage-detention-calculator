import { Copy, Printer } from 'lucide-react';
import React, { useState } from 'react';
import { bothCalendars, ltr } from '../engine/calendar.ts';
import type { ClockOutcome, ClockResult } from '../engine/charges.ts';
import type { ClockId, Language, Strings } from '../i18n/translations.ts';
import { btnQuiet, card } from './ui.ts';

export interface SheetItem {
  id: ClockId;
  started: boolean;
  outcome: ClockOutcome;
}

interface Props {
  items: SheetItem[];
  units: number;
  currency: string;
  lang: Language;
  t: Strings;
}

const BAND_COLORS = ['bg-amber-400', 'bg-orange-500', 'bg-rose-500', 'bg-fuchsia-600', 'bg-violet-600'];

export const ResultSheet: React.FC<Props> = ({ items, units, currency, lang, t }) => {
  const [status, setStatus] = useState('');
  const money = (n: number) => ltr(`${n.toLocaleString('en-US', { maximumFractionDigits: 2 })}${currency ? ` ${currency}` : ''}`);
  const date = (iso: string) => bothCalendars(iso, lang);
  const range = (from: number, to: number | null) => ltr(to === null ? `${from}+` : `${from}–${to}`);

  const shown = items.filter((i) => i.started);
  const ok = shown.filter((i): i is SheetItem & { outcome: ClockResult } => i.outcome.ok);
  const perUnit = ok.reduce((s, i) => s + i.outcome.total, 0);
  const n = Number.isInteger(units) && units > 0 ? units : 1;

  /** The note under a clock: what to do next while it still runs. */
  const note = (r: ClockResult) => {
    if (!r.ongoing) return '';
    if (r.chargeableDays === 0 && r.lastFreeDate) return t.returnBy.replace('{date}', date(r.lastFreeDate));
    return t.ongoing.replace('{rate}', money(r.nextDayRate));
  };

  const asText = () => {
    const lines = [`${t.sheetKicker}: ${t.worksheet}`, ''];
    for (const { id, outcome: r } of ok) {
      lines.push(`${t.clockTitle[id]}: ${money(r.total)} ${t.perUnit}`);
      lines.push(`  ${t.daysUsed}: ${r.daysUsed} · ${t.chargeable}: ${r.chargeableDays} (${t.countedTo} ${date(r.endUsed)})`);
      if (r.lastFreeDate) lines.push(`  ${t.lastFree}: ${date(r.lastFreeDate)}`);
      for (const row of r.rows) if (row.days) lines.push(`  ${t.band} ${range(row.from, row.to)}: ${row.days} × ${money(row.rate)} = ${money(row.subtotal)}`);
      if (note(r)) lines.push(`  ${note(r)}`);
      lines.push('');
    }
    lines.push(`${t.total}: ${money(perUnit)} ${t.perUnit}${n > 1 ? ` · ${money(perUnit * n)} ${t.forUnits.replace('{n}', String(n))}` : ''}`);
    lines.push('', t.limits[3], 'mostahub.com/insights/demurrage-detention-calculator');
    return lines.join('\n');
  };

  // Same fallbacks as mostahub.com's copy helper: the clipboard API, then a hidden textarea, then select the sheet.
  const copy = async () => {
    const text = asText();
    try {
      await navigator.clipboard.writeText(text);
      return setStatus(t.copied);
    } catch {}
    const area = Object.assign(document.createElement('textarea'), { value: text, readOnly: true });
    area.style.cssText = 'position:fixed;opacity:0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    if (ok) return setStatus(t.copied);
    const sheet = document.getElementById('print-area');
    if (sheet) getSelection()?.selectAllChildren(sheet);
    setStatus(t.copyFailed);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2 no-print">
        <button type="button" className={btnQuiet} onClick={copy} disabled={!ok.length}>
          <Copy className="w-4 h-4" />
          {t.copy}
        </button>
        <button type="button" className={btnQuiet} onClick={() => window.print()} disabled={!ok.length}>
          <Printer className="w-4 h-4" />
          {t.print}
        </button>
        <p className="text-sm text-slate-500 dark:text-slate-400 self-center" role="status" aria-live="polite">{status}</p>
      </div>

      <article id="print-area" className={`${card} p-4 sm:p-5 space-y-5`} aria-labelledby="sheet-title">
        <div>
          <p className="no-print text-xs text-sky-600 dark:text-sky-400 flex items-center gap-1.5">
            <i className="w-2 h-2 rounded-full bg-sky-500 animate-pulse motion-reduce:animate-none" aria-hidden />
            {t.liveTag}
          </p>
          <p className="text-xs uppercase tracking-wider rtl:tracking-normal rtl:normal-case text-slate-500 dark:text-slate-400 mt-2">{t.sheetKicker}</p>
          <h2 id="sheet-title" className="text-xl font-bold text-slate-900 dark:text-white">{t.worksheet}</h2>
        </div>

        {!shown.length ? (
          <p className="text-slate-600 dark:text-slate-300">{t.empty}</p>
        ) : (
          <>
            <div aria-live="polite">
              <p className="text-sm text-slate-600 dark:text-slate-300">{t.total}</p>
              <p className="font-display text-5xl font-black text-slate-900 dark:text-white font-mono leading-none mt-1">{money(perUnit)}</p>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                {t.perUnit}
                {n > 1 && <> · <b className="text-slate-800 dark:text-slate-100 font-mono">{money(perUnit * n)}</b> {t.forUnits.replace('{n}', String(n))}</>}
              </p>
            </div>

            {shown.map(({ id, outcome: r }) => (
              <section key={id} className="space-y-3 border-t border-slate-200 dark:border-slate-800 pt-4">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-bold text-slate-900 dark:text-white">{t.clockTitle[id]}</h3>
                  {r.ok && <span className="font-mono font-bold text-slate-900 dark:text-white">{money(r.total)}</span>}
                </div>

                {!r.ok ? (
                  <p className="text-sm text-rose-600 dark:text-rose-400">{t.fixErrors}</p>
                ) : (
                  <>
                    {r.daysUsed > 0 && (
                      <div className="flex h-3 rounded-full overflow-hidden bg-slate-200 dark:bg-slate-800" aria-hidden>
                        <div className="bg-emerald-500" style={{ width: `${(r.freeDaysUsed / r.daysUsed) * 100}%` }} />
                        {r.rows.map((row, i) => row.days > 0 && (
                          <div key={i} className={BAND_COLORS[i % BAND_COLORS.length]} style={{ width: `${(row.days / r.daysUsed) * 100}%` }} />
                        ))}
                      </div>
                    )}

                    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                      <dt className="text-slate-500 dark:text-slate-400">{t.daysUsed}</dt>
                      <dd className="font-mono text-slate-900 dark:text-slate-100">{r.daysUsed}</dd>
                      <dt className="text-slate-500 dark:text-slate-400">{t.freeUsed}</dt>
                      <dd className="font-mono text-slate-900 dark:text-slate-100">{r.freeDaysUsed} / {r.freeDays}</dd>
                      <dt className="text-slate-500 dark:text-slate-400">{t.chargeable}</dt>
                      <dd className="font-mono text-slate-900 dark:text-slate-100">{r.chargeableDays}</dd>
                      {r.lastFreeDate && (
                        <>
                          <dt className="text-slate-500 dark:text-slate-400">{t.lastFree}</dt>
                          <dd className="text-slate-900 dark:text-slate-100">{date(r.lastFreeDate)}</dd>
                        </>
                      )}
                      <dt className="text-slate-500 dark:text-slate-400">{t.firstCharge}</dt>
                      <dd className="text-slate-900 dark:text-slate-100">{date(r.firstChargeDate)}</dd>
                      <dt className="text-slate-500 dark:text-slate-400">{t.countedTo}</dt>
                      <dd className="text-slate-900 dark:text-slate-100">{date(r.endUsed)}</dd>
                    </dl>

                    {note(r) && (
                      <p className="text-sm rounded-lg p-3 bg-amber-50 text-amber-900 border border-amber-200 dark:bg-amber-500/10 dark:text-amber-200 dark:border-amber-500/30">
                        {note(r)}
                      </p>
                    )}

                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-slate-500 dark:text-slate-400 text-start">
                          <th className="text-start font-medium py-1">{t.band}</th>
                          <th className="text-end font-medium py-1">{t.days}</th>
                          <th className="text-end font-medium py-1">{t.rate}</th>
                          <th className="text-end font-medium py-1">{t.subtotal}</th>
                        </tr>
                      </thead>
                      <tbody className="font-mono">
                        {r.freeDays > 0 && (
                          <tr className="border-t border-slate-100 dark:border-slate-800">
                            <td className="py-1.5"><i className="inline-block w-2.5 h-2.5 rounded-sm bg-emerald-500 me-1.5" aria-hidden />{range(1, r.freeDays)} · {t.free}</td>
                            <td className="text-end">{r.freeDaysUsed}</td>
                            <td className="text-end">0</td>
                            <td className="text-end">0</td>
                          </tr>
                        )}
                        {r.rows.map((row, i) => (
                          <tr key={i} className="border-t border-slate-100 dark:border-slate-800">
                            <td className="py-1.5"><i className={`inline-block w-2.5 h-2.5 rounded-sm me-1.5 ${BAND_COLORS[i % BAND_COLORS.length]}`} aria-hidden />{range(row.from, row.to)}</td>
                            <td className="text-end">{row.days}</td>
                            <td className="text-end">{money(row.rate)}</td>
                            <td className="text-end">{money(row.subtotal)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </>
                )}
              </section>
            ))}
          </>
        )}

        <div className="border-t border-slate-200 dark:border-slate-800 pt-4">
          <h4 className="text-sm font-bold text-slate-900 dark:text-white">{t.limitsTitle}</h4>
          <ul className="mt-2 space-y-1 text-sm text-slate-600 dark:text-slate-300 list-disc ps-5">
            {t.limits.map((l) => <li key={l}>{l}</li>)}
          </ul>
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">mostahub.com/insights/demurrage-detention-calculator</p>
        </div>
      </article>
      <p className="text-sm text-slate-500 dark:text-slate-400 no-print">{t.privacy}</p>
    </div>
  );
};
