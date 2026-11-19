import { Container, RotateCcw, Sparkles, TrainFront } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { ClockCard } from './components/ClockCard.tsx';
import { ResultSheet, type SheetItem } from './components/ResultSheet.tsx';
import { btnPrimary, btnQuiet, card, field, hint, labelCls, seg } from './components/ui.ts';
import { todayIso } from './engine/calendar.ts';
import { computeClock } from './engine/charges.ts';
import { activeClocks, emptyForms, type Equipment, exampleForms, type Mode, num, toClockInput } from './form.ts';
import { type Language, translations } from './i18n/translations.ts';

// The language and theme a reader chose in mostahub.com's display settings (same origin), if any. English and dark otherwise.
const sitePrefs = (() => {
  try {
    return JSON.parse(localStorage.getItem('mostahub-display') || '{}');
  } catch {
    return {};
  }
})();
// Set before the first render, so the page never paints in the other theme and fades across.
document.documentElement.classList.toggle('dark', sitePrefs.theme !== 'light');

export const App: React.FC = () => {
  const [lang, setLang] = useState<Language>(sitePrefs.lang === 'fa' ? 'fa' : 'en');
  const [calendar, setCalendar] = useState<'g' | 'j'>(sitePrefs.lang === 'fa' ? 'j' : 'g');
  const [equipment, setEquipment] = useState<Equipment>('container');
  const [mode, setMode] = useState<Mode>('separate');
  const [units, setUnits] = useState('1');
  const [currency, setCurrency] = useState('USD');
  const [forms, setForms] = useState(emptyForms);
  const [showExampleNote, setShowExampleNote] = useState(false);
  const t = translations[lang];

  useEffect(() => {
    document.documentElement.dir = lang === 'fa' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
  }, [lang]);

  const asOf = todayIso();
  const ids = activeClocks(equipment, mode);
  const items: SheetItem[] = ids.map((id) => {
    const f = forms[id];
    return {
      id,
      started: f.start !== '' || f.freeDays !== '' || f.tiers.some((x) => x.rate !== ''),
      outcome: computeClock(toClockInput(f), asOf),
    };
  });

  const example = () => {
    setForms(exampleForms());
    setUnits('2');
    setCurrency('USD');
    setShowExampleNote(true);
  };
  const clear = () => {
    setForms(emptyForms());
    setUnits('1');
    setShowExampleNote(false);
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-[74rem] mx-auto px-4 py-2.5 flex flex-wrap items-center gap-3">
          <a href="../" className="inline-flex items-center min-h-[44px] text-sm text-slate-500 dark:text-slate-400 hover:underline">{t.back}</a>
          <div className="min-w-0 flex-1 basis-60">
            <h1 className={`font-display text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white ${lang === 'en' ? 'uppercase tracking-wide' : ''}`}>{t.appTitle}</h1>
            <p className={`${hint} hidden sm:block`}>{t.appSubtitle}</p>
          </div>
          <div className="flex rounded-lg p-0.5 bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800" role="group" aria-label="Language">
            {(['fa', 'en'] as const).map((l) => (
              <button
                key={l}
                type="button"
                aria-pressed={lang === l}
                onClick={() => {
                  setLang(l);
                  setCalendar(l === 'fa' ? 'j' : 'g');
                }}
                className={`min-h-[40px] px-3 rounded-md text-sm ${lang === l ? 'bg-sky-600 text-white font-bold' : 'text-slate-600 dark:text-slate-300'}`}
              >
                {l === 'fa' ? 'فارسی' : 'EN'}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="max-w-[74rem] mx-auto px-4 py-5 grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-5 items-start">
        <div className="space-y-4 min-w-0">
          <section className={`${card} p-4 sm:p-5 space-y-4`} aria-labelledby="setup-title">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="setup-title" className="text-lg font-bold text-slate-900 dark:text-white">{t.setupTitle}</h2>
              <div className="flex gap-2">
                <button type="button" className={btnPrimary} onClick={example}>
                  <Sparkles className="w-4 h-4" />
                  {t.example}
                </button>
                <button type="button" className={btnQuiet} onClick={clear}>
                  <RotateCcw className="w-4 h-4" />
                  {t.clear}
                </button>
              </div>
            </div>
            {showExampleNote && <p className="text-sm text-amber-800 dark:text-amber-200">{t.exampleNote}</p>}

            <div className="space-y-1">
              <p className={labelCls} id="eq-label">{t.equipment}</p>
              <div className="flex gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800" role="group" aria-labelledby="eq-label">
                <button type="button" aria-pressed={equipment === 'container'} className={seg(equipment === 'container')} onClick={() => setEquipment('container')}>
                  <Container className="w-4 h-4" />
                  {t.container}
                </button>
                <button type="button" aria-pressed={equipment === 'wagon'} className={seg(equipment === 'wagon')} onClick={() => setEquipment('wagon')}>
                  <TrainFront className="w-4 h-4" />
                  {t.wagon}
                </button>
              </div>
            </div>

            {equipment === 'container' && (
              <div className="space-y-1">
                <p className={labelCls} id="mode-label">{t.mode}</p>
                <div className="flex gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800" role="group" aria-labelledby="mode-label">
                  <button type="button" aria-pressed={mode === 'separate'} className={seg(mode === 'separate')} onClick={() => setMode('separate')}>{t.separate}</button>
                  <button type="button" aria-pressed={mode === 'combined'} className={seg(mode === 'combined')} onClick={() => setMode('combined')}>{t.combined}</button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="units" className={labelCls}>{t.units}</label>
                <input id="units" inputMode="numeric" value={units} onChange={(e) => setUnits(e.target.value)} className={field} aria-describedby="units-hint" />
                <p id="units-hint" className={hint}>{t.unitsHelp}</p>
              </div>
              <div className="space-y-1">
                <label htmlFor="currency" className={labelCls}>{t.currency}</label>
                <input id="currency" value={currency} maxLength={8} onChange={(e) => setCurrency(e.target.value)} className={field} />
              </div>
            </div>

            <div className="space-y-1">
              <p className={labelCls} id="cal-label">{t.datesIn}</p>
              <div className="flex gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800" role="group" aria-labelledby="cal-label">
                <button type="button" aria-pressed={calendar === 'j'} className={seg(calendar === 'j')} onClick={() => setCalendar('j')}>{t.persianCal}</button>
                <button type="button" aria-pressed={calendar === 'g'} className={seg(calendar === 'g')} onClick={() => setCalendar('g')}>{t.gregorianCal}</button>
              </div>
            </div>
          </section>

          {ids.map((id, i) => (
            <ClockCard
              key={id}
              id={id}
              form={forms[id]}
              onChange={(f) => setForms((all) => ({ ...all, [id]: f }))}
              errors={items[i].outcome.ok ? [] : items[i].outcome.errors}
              calendar={calendar}
              lang={lang}
              t={t}
              currency={currency}
            />
          ))}

          <a href="#worksheet" className="lg:hidden flex justify-center min-h-[44px] items-center text-sky-600 dark:text-sky-400 font-semibold">{t.seeWorksheet}</a>
        </div>

        <div id="worksheet" className="lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto min-w-0 scroll-mt-24">
          <ResultSheet items={items} units={num(units)} currency={currency.trim()} lang={lang} t={t} />
        </div>
      </main>
    </div>
  );
};
