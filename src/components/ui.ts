// Shared class strings: light by default, `dark:` follows the class on <html>.
export const card = 'bg-white border border-slate-200 shadow-sm dark:bg-slate-900 dark:border-slate-800 rounded-2xl';
export const labelCls = 'block text-sm font-semibold text-slate-700 dark:text-slate-200';
export const hint = 'text-xs text-slate-500 dark:text-slate-400';
export const field =
  'w-full min-h-[44px] rounded-lg px-3 py-2 text-base bg-white border border-slate-300 text-slate-900 ' +
  'focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500 disabled:opacity-50 ' +
  'dark:bg-slate-950 dark:border-slate-700 dark:text-slate-100 font-mono';
export const btn =
  'inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-lg text-sm font-semibold transition-colors ' +
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500';
export const btnPrimary = `${btn} bg-sky-600 hover:bg-sky-500 text-white`;
export const btnQuiet =
  `${btn} bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 ` +
  'dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-100 dark:border-slate-700';
export const seg = (on: boolean) =>
  `${btn} flex-1 ${on ? 'bg-sky-600 text-white' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'}`;
