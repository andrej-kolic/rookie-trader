/** The markets whose past trades are stored. */
export const HISTORY_MARKETS = ['BTC/USD', 'ETH/USD', 'SOL/USD'] as const;

export type HistoryMarket = (typeof HISTORY_MARKETS)[number];

/** The first and last day with stored trades. */
export const HISTORY_FIRST_DAY = '2026-01-01';
export const HISTORY_LAST_DAY = '2026-09-30';

/** Both days are included, are in UTC and are written as `2026-03-31`. */
// oxlint-disable-next-line typescript/consistent-type-definitions -- passed as Record<string, string>
export type HistoryPeriod = {
  from: string;
  to: string;
};

export type TradeHistoryFilter = HistoryPeriod & {
  market: HistoryMarket;
  /** The time in the period to start at, in UTC, such as `2026-03-15T14:00`. */
  at?: string;
};

const DEFAULT_MARKET: HistoryMarket = 'BTC/USD';
const DEFAULT_PERIOD: HistoryPeriod = {
  from: HISTORY_FIRST_DAY,
  to: HISTORY_LAST_DAY,
};

const isHistoryMarket = (value: string | null): value is HistoryMarket =>
  HISTORY_MARKETS.some((market) => market === value);

function isStoredDay(day: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const date = new Date(`${day}T00:00:00Z`);
  // JavaScript turns `2026-02-30` into `2026-03-02`, so the date has to give
  // back the same text.
  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().startsWith(day) &&
    day >= HISTORY_FIRST_DAY &&
    day <= HISTORY_LAST_DAY
  );
}

/** Returns the following day: `2026-03-31` → `2026-04-01` */
export function getNextDay(day: string): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

/** Returns what is wrong with a period, or `null` when it can be used. */
export function getPeriodError({ from, to }: HistoryPeriod): string | null {
  if (!isStoredDay(from) || !isStoredDay(to)) {
    return `Pick days from ${HISTORY_FIRST_DAY} to ${HISTORY_LAST_DAY}.`;
  }
  if (from > to) {
    return 'The first day must not be after the last day.';
  }
  return null;
}

/**
 * Tells whether a time such as `2026-03-15T14:00` exists and is in the period.
 */
export function isTimeInPeriod(
  time: string,
  { from, to }: HistoryPeriod,
): boolean {
  const [day = '', clock = ''] = time.split('T');
  return (
    isStoredDay(day) &&
    /^([01]\d|2[0-3]):[0-5]\d$/.test(clock) &&
    day >= from &&
    day <= to
  );
}

/**
 * Returns the time suggested for a jump, noon on the last day: `2026-09-30` →
 * `2026-09-30T12:00`. Trades there are recent, and even a period of one day has
 * trades both before and after it.
 */
export const getDefaultJumpTime = ({ to }: HistoryPeriod): string =>
  `${to}T12:00`;

/**
 * Reads the market, period and start time from the page address.
 *
 * - A missing or invalid market becomes `tradePair`, the pair open on the Trade
 *   page, or BTC/USD when no trades of that pair are stored.
 * - A missing or invalid period becomes all stored days, starting at noon on
 *   the last day.
 * - With a valid period, a missing or invalid time to start at is left out, and
 *   the list starts with the period.
 */
export function parseTradeHistoryFilter(
  params: URLSearchParams,
  tradePair: string | null,
): TradeHistoryFilter {
  const market = [params.get('market'), tradePair].find(isHistoryMarket);
  const period = {
    from: params.get('from') ?? '',
    to: params.get('to') ?? '',
  };
  if (getPeriodError(period)) {
    return {
      market: market ?? DEFAULT_MARKET,
      ...DEFAULT_PERIOD,
      at: getDefaultJumpTime(DEFAULT_PERIOD),
    };
  }
  const at = params.get('at');
  return {
    market: market ?? DEFAULT_MARKET,
    ...period,
    ...(at && isTimeInPeriod(at, period) && { at }),
  };
}
