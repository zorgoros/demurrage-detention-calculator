import React from 'react';
import { bandOf } from '../engine/charges.ts';
import type { Fmt } from '../format.ts';
import { fill, type Strings } from '../i18n/translations.ts';
import { type Computed, phasesOf } from '../model.ts';

export const BAND_CLASSES = ['b0', 'b1', 'b2', 'b3', 'b4'];

interface Props {
  all: Computed[];
  selected: Computed;
  report: string;
  cheapestId: string | null;
  onSelect: (id: string) => void;
  t: Strings;
  f: Fmt;
}

/** The paper worksheet: the comparison (two or more options), then the selected option in full. The same on screen and in print. */
export const Sheet: React.FC<Props> = ({ all, selected, report, cheapestId, onSelect, t, f }) => {
  const shown = all.filter((c) => c.started);
  const range = (from: number, to: number | null) => f.number(from) + (to === null ? '+' : `–${f.number(to)}`);
  const lastFree = (c: Computed) => {
    const dates = phasesOf(c).map((p) => p.result.lastFreeDate).filter(Boolean) as string[];
    return dates.length ? dates.map(f.date).join(' · ') : '—';
  };
  const cur = selected.tariff.currency;

  return (
    <article className="sheet" id="sheet" tabIndex={-1} aria-labelledby="sheet-title">
      <p className="sheet-live" aria-hidden="true"><i className="dot" />{t.sheetLive}</p>
      <p className="sheet-kicker">{t.sheetKicker}</p>
      <h3 id="sheet-title">{t.worksheet}</h3>

      {!shown.length && <p className="empty">{t.empty}</p>}

      {shown.length >= 2 && (
        <>
          <h4>{t.compareTitle}</h4>
          <div className="table-wrap">
            <table className="compare">
              <thead>
                <tr><th scope="col">{t.colOption}</th><th scope="col">{t.colTotal}</th><th scope="col">{fill(t.colIn, { cur: report })}</th><th scope="col">{t.colCharged}</th></tr>
              </thead>
              <tbody>
                {shown.map((c) => (
                  <tr key={c.option.id} className={c.option.id === selected.option.id ? 'is-selected' : ''}>
                    <th scope="row">
                      <button type="button" className="row-link" onClick={() => onSelect(c.option.id)} aria-label={fill(t.showOption, { name: c.option.name })} aria-pressed={c.option.id === selected.option.id}>{c.option.name}</button>
                      {c.option.id === cheapestId && <> <span className="chip ok">{t.cheapest}</span></>}
                    </th>
                    <td>{c.total === null ? <span className="chip warn">{t.incomplete}</span> : f.money(c.total, c.tariff.currency)}</td>
                    <td>{c.converted === null ? '—' : f.money(c.converted, report)}</td>
                    <td>{c.total === null ? '—' : f.number(phasesOf(c).reduce((s, p) => s + p.result.chargeableDays, 0))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {selected.started && (
        <section className="detail" aria-label={selected.option.name}>
          {shown.length >= 2 && <h4>{selected.option.name}</h4>}
          {selected.total !== null && (
            <>
              <p className="big"><b>{f.money(selected.perUnit!, cur)}</b> <span>{t.perUnit}</span></p>
              {selected.units > 1 && <p className="sub-total">{fill(t.forUnits, { total: f.money(selected.total, cur), n: selected.units })}</p>}
              {report !== cur && (
                <p className="sub-total">{selected.converted === null ? fill(t.noRate, { cur: `${cur} / ${report}` }) : fill(t.inReport, { total: f.money(selected.converted, report) })}</p>
              )}
              {shown.length >= 2 && <p className="sub-total">{t.colLastFree}: {lastFree(selected)}</p>}
            </>
          )}

          {selected.clocks.map(({ id, outcome: r }) => (
            <div className="clock-sheet" key={id}>
              <p className="clock-name"><b>{t.clockTitle[id]}</b>{r.ok && <span>{f.money(r.total, cur)}</span>}</p>
              {!r.ok ? (
                <p className="sheet-err">{t.fixErrors}</p>
              ) : (
                <>
                  {r.daysUsed > 0 && (
                    <div className="timeline" aria-hidden="true">
                      {Array.from({ length: Math.min(r.daysUsed, 60) }, (_, i) => {
                        const day = Math.round(((i + 1) * r.daysUsed) / Math.min(r.daysUsed, 60)); // a long clock is sampled to 60 cells
                        const b = bandOf(r, day);
                        return <span key={i} className={b < 0 ? 'free' : BAND_CLASSES[b % BAND_CLASSES.length]} />;
                      })}
                    </div>
                  )}
                  <dl className="rows">
                    <dt>{t.daysUsed}</dt><dd>{f.number(r.daysUsed)}</dd>
                    <dt>{t.freeUsed}</dt><dd>{f.number(r.freeDaysUsed)} / {f.number(r.freeDays)}</dd>
                    <dt>{t.chargeable}</dt><dd>{f.number(r.chargeableDays)}</dd>
                    {r.lastFreeDate && <><dt>{t.lastFree}</dt><dd>{f.date(r.lastFreeDate)}</dd></>}
                    <dt>{t.firstCharge}</dt><dd>{f.date(r.firstChargeDate)}</dd>
                    <dt>{t.countedTo}</dt><dd>{f.date(r.endUsed)}</dd>
                  </dl>
                  {r.ongoing && (
                    <p className="note-box">
                      {r.chargeableDays === 0 && r.lastFreeDate ? fill(t.returnBy, { date: f.date(r.lastFreeDate) }) : fill(t.ongoing, { rate: f.money(r.nextDayRate, cur) })}
                    </p>
                  )}
                  <table className="bands-table">
                    <thead><tr><th scope="col">{t.band}</th><th scope="col">{t.days}</th><th scope="col">{t.rate}</th><th scope="col">{t.subtotal}</th></tr></thead>
                    <tbody>
                      {r.freeDays > 0 && (
                        <tr><td><i className="sw free" aria-hidden="true" />{range(1, r.freeDays)} · {t.free}</td><td>{f.number(r.freeDaysUsed)}</td><td>0</td><td>0</td></tr>
                      )}
                      {r.rows.map((row, i) => (
                        <tr key={i}>
                          <td><i className={`sw ${BAND_CLASSES[i % BAND_CLASSES.length]}`} aria-hidden="true" />{range(row.from, row.to)}</td>
                          <td>{f.number(row.days)}</td>
                          <td>{f.money(row.rate, cur)}</td>
                          <td>{f.money(row.subtotal, cur)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </>
              )}
            </div>
          ))}
        </section>
      )}

      <h4>{t.limitsTitle}</h4>
      <ul className="sheet-limits">{t.limits.map((l) => <li key={l}>{l}</li>)}</ul>
      <p className="sheet-foot">mostahub.com/insights/demurrage-detention-calculator</p>
    </article>
  );
};
