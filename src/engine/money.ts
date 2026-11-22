/** Units of each currency for 1 USD, as exchange-rate sources publish them. */
export type Rates = Record<string, number>;

const isRate = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n > 0;

/** The reader's own rates win over the online ones, currency by currency. Bad values are dropped, never used. */
export function mergeRates(online: Rates | null, own: Record<string, number>): Rates {
  const out: Rates = { USD: 1 };
  for (const [k, v] of Object.entries(online ?? {})) if (isRate(v)) out[k] = v;
  for (const [k, v] of Object.entries(own)) if (isRate(v)) out[k] = v;
  out.USD = 1;
  return out;
}

/** amount in `from`, expressed in `to`, through USD; null when either rate is unknown. */
export function convert(amount: number, from: string, to: string, rates: Rates): number | null {
  if (from === to) return amount;
  const a = rates[from];
  const b = rates[to];
  return isRate(a) && isRate(b) ? (amount / a) * b : null;
}

/** Only what a rates response must hold to be used: a success flag and positive numbers. Anything else is ignored. */
export function parseRatesResponse(json: unknown): { rates: Rates; updated: string } | null {
  if (!json || typeof json !== 'object') return null;
  const j = json as { result?: unknown; rates?: unknown; time_last_update_utc?: unknown };
  if (j.result !== 'success' || !j.rates || typeof j.rates !== 'object') return null;
  const rates: Rates = {};
  for (const [k, v] of Object.entries(j.rates as Record<string, unknown>)) if (/^[A-Z]{3}$/.test(k) && isRate(v)) rates[k] = v;
  if (!rates.USD) return null;
  return { rates, updated: typeof j.time_last_update_utc === 'string' ? j.time_last_update_utc : '' };
}
