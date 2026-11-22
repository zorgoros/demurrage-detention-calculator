import React, { useEffect } from 'react';
import { addDays } from '../engine/calendar.ts';
import { bandOf, costUpTo } from '../engine/charges.ts';
import type { Fmt } from '../format.ts';
import { fill, type Strings } from '../i18n/translations.ts';
import { daysOf, type Phase } from '../model.ts';

/** Where day k (1-based, clocks one after another) falls: its clock, its day in that clock, its band, its date, the cost so far. */
export function locate(phases: Phase[], k: number) {
  let before = 0;
  let spent = 0;
  for (const [i, p] of phases.entries()) {
    const n = p.result.daysUsed;
    if (k <= before + n || i === phases.length - 1) {
      const d = Math.max(1, Math.min(n, k - before));
      return { index: i, phase: p, day: d, band: bandOf(p.result, d), date: addDays(p.result.endUsed, d - n), cost: spent + costUpTo(p.result, d) };
    }
    before += n;
    spent += p.result.total;
  }
  return null;
}

interface Props {
  phases: Phase[];
  day: number;
  onDay: (d: number) => void;
  playing: boolean;
  onPlaying: (p: boolean) => void;
  still: boolean;
  currency: string;
  t: Strings;
  f: Fmt;
}

/** A day scrubber over the selected option: previous, play or stop, next, and a slider. The island's container follows it. */
export const Player: React.FC<Props> = ({ phases, day, onDay, playing, onPlaying, still, currency, t, f }) => {
  const n = daysOf(phases);
  const rtl = document.documentElement.dir === 'rtl';
  useEffect(() => {
    if (!playing) return;
    if (day >= n) return onPlaying(false);
    const id = setTimeout(() => onDay(day + 1), 450);
    return () => clearTimeout(id);
  }, [playing, day, n]);
  if (!n) return null;
  const at = locate(phases, day)!;
  return (
    <div className="player" role="group" aria-label={t.playerLabel}>
      <div className="player-head">
        <b>{fill(t.dayOf, { d: f.number(day), n: f.number(n) })}</b>
        <span>{fill(t.phaseDay, { clock: t.clockTitle[at.phase.id], d: f.number(at.day), date: f.date(at.date) })}</span>
      </div>
      <div className="player-row">
        {/* Arrows point the way the page reads (design rules): back is › on a right-to-left page. */}
        <button type="button" onClick={() => onDay(Math.max(1, day - 1))} disabled={day <= 1} aria-label={t.prevDay}>{rtl ? '›' : '‹'}</button>
        <button type="button" className="primary" onClick={() => { if (day >= n) onDay(1); onPlaying(!playing); }} disabled={still} aria-pressed={playing}>{playing ? t.stop : t.play}</button>
        <button type="button" onClick={() => onDay(Math.min(n, day + 1))} disabled={day >= n} aria-label={t.nextDay}>{rtl ? '‹' : '›'}</button>
        <input type="range" min={1} max={n} value={day} onChange={(e) => { onPlaying(false); onDay(+e.target.value); }} aria-label={t.playerLabel} aria-valuetext={fill(t.dayOf, { d: day, n })} />
      </div>
      <p className="player-cost" aria-live="polite">
        <span className={`sw ${at.band < 0 ? 'free' : `b${at.band % 5}`}`} aria-hidden="true" />
        {at.band < 0 ? t.free : `${t.band} ${at.band + 1}`} · {t.soFar}: <b>{f.money(at.cost, currency)}</b>
      </p>
    </div>
  );
};
