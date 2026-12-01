import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  activeClocks, blankOption, duplicate, exampleOptions, linkTargets, num, type Option, type Part, removeOption, resolve, setLink,
} from './cases.ts';
import { ShipmentFields, TariffFields } from './components/Fields.tsx';
import { Glossary } from './components/Term.tsx';
import { locate, Player } from './components/Player.tsx';
import { COMMON, RatesPanel } from './components/RatesPanel.tsx';
import { Sheet } from './components/Sheet.tsx';
import { todayIso } from './engine/calendar.ts';
import { bandOf, type ClockError } from './engine/charges.ts';
import { mergeRates, parseRatesResponse, type Rates } from './engine/money.ts';
import { formatters } from './format.ts';
import { fill, type Language, translations } from './i18n/translations.ts';
import { compute, daysOf, phasesOf } from './model.ts';
import { mountWorld } from './world.ts';

// The site's own function fetches the rates (mostahub.com netlify/functions/rates.mjs); vite.config.ts proxies it in dev.
const RATES_URL = '/api/rates';
const RATES_KEY = 'ddc-rates';
const RATES_TTL = 12 * 3600e3;
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

// The page sets <html lang>; the site's display settings move the reader to the page in their language.
const pageLang = (): Language => {
  const l = document.documentElement.lang.slice(0, 2);
  return l === 'fa' || l === 'ru' ? l : 'en';
};

export const App: React.FC = () => {
  const lang = pageLang();
  const t = translations[lang];
  const f = useMemo(() => formatters(lang), [lang]);
  const letterName = (i: number) => fill(t.optionLetter, { l: LETTERS[i] ?? String(i + 1) });
  const nextName = (list: Option[]) => letterName([...LETTERS].findIndex((_, i) => !list.some((o) => o.name === letterName(i))));

  const [options, setOptions] = useState<Option[]>(() => [blankOption(letterName(0))]);
  const [selectedId, setSelectedId] = useState(options[0].id);
  const [report, setReport] = useState('USD');
  const [own, setOwn] = useState<Record<string, string>>({});
  const [online, setOnline] = useState<{ rates: Rates; updated: string } | null>(null);
  const [ratesStatus, setRatesStatus] = useState<'loading' | 'ok' | 'failed'>('loading');
  const [calendar, setCalendar] = useState<'g' | 'j'>(lang === 'fa' ? 'j' : 'g');
  const [resetKey, setResetKey] = useState(0);
  const [exampleShown, setExampleShown] = useState(false);
  const [day, setDay] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [copyStatus, setCopyStatus] = useState('');

  // The day's rates: from this browser's cache when under 12 hours old, else from the service. Only the request goes out.
  useEffect(() => {
    try {
      const cached = JSON.parse(localStorage.getItem(RATES_KEY) || 'null');
      const parsed = cached && Date.now() - cached.at < RATES_TTL ? parseRatesResponse(cached.json) : null;
      if (parsed) {
        setOnline(parsed);
        setRatesStatus('ok');
        return;
      }
    } catch {}
    const ctl = new AbortController();
    let cancelled = false; // unmounted (or React's dev double run): not a failure to report
    const timer = setTimeout(() => ctl.abort(), 8000);
    fetch(RATES_URL, { signal: ctl.signal, credentials: 'omit', referrerPolicy: 'no-referrer' })
      .then((r) => r.json())
      .then((json) => {
        const parsed = parseRatesResponse(json);
        if (!parsed) throw new Error('bad rates');
        setOnline(parsed);
        setRatesStatus('ok');
        try { localStorage.setItem(RATES_KEY, JSON.stringify({ at: Date.now(), json })); } catch {}
      })
      .catch(() => { if (!cancelled) setRatesStatus('failed'); })
      .finally(() => clearTimeout(timer));
    return () => {
      cancelled = true;
      ctl.abort();
    };
  }, []);

  const rates = useMemo(() => mergeRates(online?.rates ?? null, Object.fromEntries(Object.entries(own).map(([k, v]) => [k, num(v)]))), [online, own]);
  const asOf = todayIso();
  const all = compute(options, asOf, report, rates);
  const selected = all.find((c) => c.option.id === selectedId) ?? all[0];
  const sel = selected.option;
  const phases = phasesOf(selected);
  const totalDays = daysOf(phases);
  const complete = all.filter((c) => c.started && c.converted !== null);
  const cheapestId = complete.length >= 2 ? complete.reduce((a, b) => (b.converted! < a.converted! ? b : a)).option.id : null;
  const anyTyped = options.length > 1 || all.some((c) => c.started);

  // The day scrubber starts at the last day whenever the option or its length changes.
  useEffect(() => { setDay(totalDays); setPlaying(false); }, [selectedId, totalDays]);
  const shownDay = day >= 1 && day <= totalDays ? day : totalDays;

  // The island follows the selected option and the day.
  const world = useRef<ReturnType<typeof mountWorld> | undefined>(undefined);
  const still = !!((window as any).InsightsDisplay?.still?.matches ?? matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    if (world.current === undefined) world.current = mountWorld();
    world.current?.update(
      phases.length
        ? {
            equipment: selected.shipment.equipment,
            combined: selected.shipment.mode === 'combined',
            clocks: phases.map((p) => ({ days: p.result.daysUsed, free: p.result.freeDays, bands: Array.from({ length: p.result.daysUsed }, (_, i) => bandOf(p.result, i + 1)) })),
          }
        : null,
      shownDay,
    );
  });

  const patch = (id: string, fn: (o: Option) => Option) => setOptions((list) => list.map((o) => (o.id === id ? fn(o) : o)));
  // Errors show once an option has something typed, not on an empty form.
  const errors = Object.fromEntries((selected.started ? selected.clocks : []).map((c) => [c.id, c.outcome.ok ? [] : c.outcome.errors])) as Partial<Record<string, ClockError[]>>;

  const startOver = () => {
    if (anyTyped && !confirm(t.askClear)) return;
    const first = blankOption(letterName(0));
    setOptions([first]);
    setSelectedId(first.id);
    setReport('USD');
    setOwn({});
    setCalendar(lang === 'fa' ? 'j' : 'g');
    setExampleShown(false);
    setPlaying(false);
    setCopyStatus('');
    setResetKey((k) => k + 1); // remounts the form: half-typed dates and selects are cleared too
  };
  const example = () => {
    if (anyTyped && !confirm(t.askExample)) return;
    const list = exampleOptions(asOf, [letterName(0), letterName(1), letterName(2)]);
    setOptions(list);
    setSelectedId(list[0].id);
    setReport(lang === 'ru' ? 'RUB' : lang === 'fa' ? 'IRR' : 'USD');
    setExampleShown(true);
    setCopyStatus('');
    setResetKey((k) => k + 1);
  };

  const linkPicker = (part: Part) => {
    const from = part === 'shipment' ? sel.shipmentFrom : sel.tariffFrom;
    const targets = linkTargets(options, sel.id, part);
    const source = options.find((o) => o.id === from);
    const followed = options.some((o) => (part === 'shipment' ? o.shipmentFrom : o.tariffFrom) === sel.id);
    return (
      <>
        <label className="field" htmlFor={`${sel.id}-${part}-link`}><span>{part === 'shipment' ? t.shipmentOf : t.tariffOf}</span></label>
        <select id={`${sel.id}-${part}-link`} value={from ?? ''} disabled={!from && !targets.length} onChange={(e) => setOptions((list) => setLink(list, sel.id, part, e.target.value || null))}>
          <option value="">{t.partOwn}</option>
          {source && <option value={source.id}>{fill(t.partSame, { name: source.name })}</option>}
          {targets.filter((o) => o.id !== from).map((o) => <option key={o.id} value={o.id}>{fill(t.partSame, { name: o.name })}</option>)}
        </select>
        {followed && <p className="hint">{t.followedBy}</p>}
        {source && (
          <div className="linked">
            <p className="hint">{fill(part === 'shipment' ? t.followsShipment : t.followsTariff, { name: source.name })}</p>
            <div className="actions"><button type="button" onClick={() => setOptions((list) => setLink(list, sel.id, part, null))}>{t.makeOwn}</button></div>
          </div>
        )}
      </>
    );
  };

  const copyText = () => {
    const shown = all.filter((c) => c.started);
    if (!shown.length) return '';
    const cur = selected.tariff.currency;
    const L = [`${t.sheetKicker}: ${t.worksheet}`, ''];
    if (shown.length >= 2) {
      L.push(t.compareTitle);
      for (const c of shown)
        L.push(`- ${c.option.name}: ${c.total === null ? t.incomplete : f.money(c.total, c.tariff.currency)}${c.converted !== null && c.tariff.currency !== report ? ` (≈ ${f.money(c.converted, report)})` : ''}${c.option.id === cheapestId ? ` ${t.cheapest}` : ''}`);
      L.push('');
    }
    L.push(sel.name);
    for (const { id, outcome: r } of selected.clocks) {
      if (!r.ok) { L.push(`${t.clockTitle[id]}: ${t.fixErrors}`); continue; }
      L.push(`${t.clockTitle[id]}: ${f.money(r.total, cur)} ${t.perUnit}`);
      L.push(`  ${t.daysUsed}: ${r.daysUsed} · ${t.chargeable}: ${r.chargeableDays} · ${t.countedTo} ${f.date(r.endUsed)}`);
      if (r.lastFreeDate) L.push(`  ${t.lastFree}: ${f.date(r.lastFreeDate)}`);
      for (const row of r.rows) if (row.days) L.push(`  ${t.band} ${row.from}${row.to === null ? '+' : `–${row.to}`}: ${row.days} × ${f.money(row.rate, cur)} = ${f.money(row.subtotal, cur)}`);
    }
    if (selected.total !== null) L.push('', `${t.colTotal}: ${fill(t.forUnits, { total: f.money(selected.total, cur), n: selected.units })}`);
    L.push('', t.limits[4], 'mostahub.com/insights/demurrage-detention-calculator');
    return L.join('\n');
  };
  // Same fallbacks as mostahub.com's copy helper: the clipboard, then a hidden textarea, then select the sheet.
  const copy = async () => {
    const text = copyText();
    if (!text) return setCopyStatus(t.nothing);
    try { await navigator.clipboard.writeText(text); return setCopyStatus(t.copied); } catch {}
    const area = Object.assign(document.createElement('textarea'), { value: text, readOnly: true });
    area.style.cssText = 'position:fixed;opacity:0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    if (ok) return setCopyStatus(t.copied);
    const sheet = document.getElementById('sheet');
    if (sheet) getSelection()?.selectAllChildren(sheet);
    setCopyStatus(t.copyFailed);
  };

  const inUse = [...new Set(all.filter((c) => c.started).map((c) => c.tariff.currency))];
  const at = totalDays ? locate(phases, shownDay) : null;
  const resolved = resolve(options, sel.id);
  const updated = online?.updated && !Number.isNaN(Date.parse(online.updated)) ? f.date(new Date(online.updated).toISOString().slice(0, 10)) : '';

  return (
    <>
      <form className="panel" id="calc" autoComplete="off" noValidate onSubmit={(e) => e.preventDefault()} key={resetKey}>
        <p className="live-tag"><i className="dot" aria-hidden="true" />{t.liveTag}</p>
        <h2>{t.formTitle}</h2>
        <p className="note">{t.formNote}</p>
        <Glossary lang={lang} />
        <div className="actions">
          <button type="button" className="primary" onClick={example}>{t.example}</button>
          <button type="button" onClick={startOver}>{t.clear}</button>
        </div>
        {exampleShown && <p className="hint">{t.exampleNote}</p>}

        <fieldset>
          <legend>{t.optionsLegend}</legend>
          <div className="opts" role="tablist" aria-label={t.optionsLegend}>
            {options.map((o) => {
              const c = all.find((x) => x.option.id === o.id)!;
              return (
                <button key={o.id} type="button" role="tab" aria-selected={o.id === sel.id} onClick={() => setSelectedId(o.id)}>
                  <b>{o.name || '—'}</b>
                  <small>{c.total === null ? '—' : f.money(c.total, c.tariff.currency)}</small>
                </button>
              );
            })}
          </div>
          <div className="actions">
            <button type="button" onClick={() => { const o = blankOption(nextName(options)); setOptions([...options, o]); setSelectedId(o.id); }}>{t.addOption}</button>
            <button type="button" onClick={() => { const o = duplicate(options, sel.id, nextName(options)); setOptions([...options, o]); setSelectedId(o.id); }}>{t.duplicate}</button>
            <button type="button" disabled={options.length < 2} onClick={() => {
              if (!confirm(fill(t.askRemove, { name: sel.name }))) return;
              const left = removeOption(options, sel.id);
              setOptions(left);
              setSelectedId(left[0].id);
            }}>{t.remove}</button>
          </div>
          <label className="field" htmlFor={`${sel.id}-name`}><span>{t.optionName}</span></label>
          <input id={`${sel.id}-name`} value={sel.name} maxLength={40} onChange={(e) => patch(sel.id, (o) => ({ ...o, name: e.target.value }))} />
        </fieldset>

        <fieldset>
          <legend>{t.shipmentLegend}</legend>
          {options.length > 1 && linkPicker('shipment')}
          {!sel.shipmentFrom && (
            <ShipmentFields key={`${sel.id}-s`} uid={`${sel.id}-s`} s={sel.shipment} onChange={(s) => patch(sel.id, (o) => ({ ...o, shipment: s }))}
              calendar={calendar} onCalendar={setCalendar} lang={lang} t={t} errors={errors} />
          )}
        </fieldset>

        <fieldset>
          <legend>{t.tariffLegend}</legend>
          {options.length > 1 && linkPicker('tariff')}
          {!sel.tariffFrom && (
            <TariffFields key={`${sel.id}-t`} uid={`${sel.id}-t`} tariff={sel.tariff} onChange={(tr) => patch(sel.id, (o) => ({ ...o, tariff: tr }))}
              clocks={activeClocks(resolved.shipment)} lang={lang} t={t} errors={errors} />
          )}
        </fieldset>

        <fieldset>
          <legend>{t.currenciesLegend}</legend>
          <RatesPanel report={report} onReport={setReport} inUse={inUse} online={online?.rates ?? null} status={ratesStatus} updated={updated}
            own={own} onOwn={(c, v) => setOwn((m) => ({ ...m, [c]: v }))} lang={lang} t={t} f={f} />
        </fieldset>

        <datalist id="currencies">{COMMON.map((c) => <option key={c} value={c} />)}</datalist>
        <p className="live">
          <span role="status" aria-live="polite">{selected.total === null ? t.summaryNone : fill(t.summary, { name: sel.name, total: f.money(selected.total, selected.tariff.currency) })}</span>
          <a className="jump" href="#brief-col">{t.seeWorksheet}</a>
        </p>
      </form>

      <div className="brief-col" id="brief-col">
        <div className="actions">
          <button type="button" id="copy" onClick={copy}>{t.copy}</button>
          <button type="button" onClick={() => print()}>{t.print}</button>
        </div>
        <p id="copy-status" className="note" role="status" aria-live="polite">{copyStatus}</p>
        {at && <Player phases={phases} day={shownDay} onDay={setDay} playing={playing} onPlaying={setPlaying} still={still} currency={selected.tariff.currency} t={t} f={f} />}
        <Sheet all={all} selected={selected} report={report} cheapestId={cheapestId} onSelect={setSelectedId} t={t} f={f} />
        <p className="note">{t.privacy}</p>
        <a className="origin-btn" href="https://www.linkedin.com/in/frt-mosa/" target="_blank" rel="noopener noreferrer">{t.discuss}</a>
      </div>
    </>
  );
};
