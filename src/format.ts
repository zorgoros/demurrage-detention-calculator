import { bothCalendars, ltr } from './engine/calendar.ts';
import type { Language } from './i18n/translations.ts';

/** Numbers, money and dates as each language writes them: Latin digits everywhere, Russian grouping on the Russian page. */
export function formatters(lang: Language) {
  const locale = lang === 'ru' ? 'ru-RU' : 'en-US';
  const number = (n: number, digits = 2) => n.toLocaleString(locale, { maximumFractionDigits: digits });
  return {
    number,
    money: (n: number, cur: string) => ltr(`${number(n, n >= 1000 ? 0 : 2)}${cur ? ` ${cur}` : ''}`),
    date: (iso: string) => bothCalendars(iso, lang),
  };
}
export type Fmt = ReturnType<typeof formatters>;
