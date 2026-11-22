// Dates are plain ISO strings (YYYY-MM-DD) handled at UTC midnight, so no time zone can shift a day.
// Persian (Solar Hijri) dates come from the browser's own calendar data (Unicode CLDR), as on mostahub.com's SMGS tool.

const DAY_MS = 864e5;
const PERSIAN = new Intl.DateTimeFormat('en-u-ca-persian-nu-latn', {
  timeZone: 'UTC',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
});

export const PERSIAN_MONTHS_EN = ['Farvardin', 'Ordibehesht', 'Khordad', 'Tir', 'Mordad', 'Shahrivar', 'Mehr', 'Aban', 'Azar', 'Dey', 'Bahman', 'Esfand'];
export const PERSIAN_MONTHS_FA = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];

/** Keeps a left-to-right run (a Latin date, an amount and its currency) in order inside right-to-left text, on screen and when copied. */
export const ltr = (s: string) => `\u2066${s}\u2069`;

export const isoOf = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** Milliseconds of a real date, or NaN (rejects 2026-02-30 and anything not YYYY-MM-DD). */
export function msOf(iso: string): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return NaN;
  const t = Date.parse(iso + 'T00:00:00Z');
  return !Number.isNaN(t) && isoOf(t) === iso ? t : NaN;
}

export const isRealDate = (iso: string) => !Number.isNaN(msOf(iso));

export const addDays = (iso: string, n: number) => isoOf(msOf(iso) + n * DAY_MS);

/** Whole days from a to b (b − a). */
export const daysBetween = (a: string, b: string) => Math.round((msOf(b) - msOf(a)) / DAY_MS);

export const todayIso = () => isoOf(Date.now());

/** [year, month, day] in the Persian calendar. */
export function jalali(iso: string): [number, number, number] {
  const t = msOf(iso);
  if (Number.isNaN(t)) throw new RangeError('A real date (YYYY-MM-DD) is required');
  const p = Object.fromEntries(PERSIAN.formatToParts(new Date(t)).map((x) => [x.type, x.value]));
  return [+p.year, +p.month, +p.day];
}

/** The Gregorian date of a Persian one, or null when that day does not exist (30 Esfand in a common year, 31 Mehr…). */
export function gregorian(jy: number, jm: number, jd: number): string | null {
  if (![jy, jm, jd].every(Number.isInteger) || jm < 1 || jm > 12 || jd < 1 || jd > 31) return null;
  const near = Date.UTC(jy + 621, 2, 19) + ((jm <= 6 ? (jm - 1) * 31 : 186 + (jm - 7) * 30) + jd - 1) * DAY_MS; // within a day or two
  for (let k = -3; k <= 3; k++) {
    const iso = isoOf(near + k * DAY_MS);
    const [y, m, d] = jalali(iso);
    if (y === jy && m === jm && d === jd) return iso;
  }
  return null;
}

/** "20 Nov 2026 (29 Aban 1405)", "29 آبان 1405 (20 Nov 2026)", "20 ноября 2026 г. (29 Aban 1405)": Latin digits in all (mostahub.com design rules). */
export function bothCalendars(iso: string, lang: 'en' | 'fa' | 'ru'): string {
  const [y, m, d] = jalali(iso);
  const g = new Date(iso + 'T00:00:00Z');
  const greg = `${g.getUTCDate()} ${g.toLocaleString('en-GB', { month: 'short', timeZone: 'UTC' })} ${g.getUTCFullYear()}`;
  if (lang === 'fa') return `${d} ${PERSIAN_MONTHS_FA[m - 1]} ${y} (${ltr(greg)})`;
  if (lang === 'ru') return `${g.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })} (${d} ${PERSIAN_MONTHS_EN[m - 1]} ${y})`;
  return `${greg} (${d} ${PERSIAN_MONTHS_EN[m - 1]} ${y})`;
}
