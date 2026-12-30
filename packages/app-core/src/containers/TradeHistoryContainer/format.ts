import type { TradeHistoryRow } from '@repo/ui';
import type { HistoricalTrade } from '../../domain/HistoricalTrade';
import type { HistoryMarket } from '../../domain/TradeHistoryFilter';

// The usual number of decimals in each market's prices, so the digits line up.
const PRICE_DECIMALS: Record<HistoryMarket, number> = {
  'BTC/USD': 1,
  'ETH/USD': 2,
  'SOL/USD': 2,
};

// oxlint-disable-next-line typescript/no-unsafe-type-assertion -- fromEntries drops the key type
const priceFormats = Object.fromEntries(
  Object.entries(PRICE_DECIMALS).map(([market, decimals]) => [
    market,
    new Intl.NumberFormat(undefined, {
      minimumFractionDigits: decimals,
      // The stored prices have up to 5 decimals. None are hidden.
      maximumFractionDigits: 5,
    }),
  ]),
) as Record<HistoryMarket, Intl.NumberFormat>;

const amountFormat = new Intl.NumberFormat(undefined, {
  minimumFractionDigits: 8,
  maximumFractionDigits: 8,
});

const secondsFormat = new Intl.NumberFormat(undefined, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Shows a duration in seconds: `450` → `0.45 s` */
export const formatSeconds = (milliseconds: number) =>
  `${secondsFormat.format(milliseconds / 1000)} s`;

/**
 * Shows a time to the millisecond:
 * `2026-03-01T00:00:00.037811Z` → `2026-03-01 00:00:00.037`
 */
const formatTime = (time: string) => time.slice(0, 23).replace('T', ' ');

export function formatTrade(
  trade: HistoricalTrade,
  market: HistoryMarket,
): TradeHistoryRow {
  return {
    id: trade.id,
    time: formatTime(trade.time),
    side: trade.side,
    type: trade.orderType,
    price: priceFormats[market].format(trade.price),
    amount: amountFormat.format(trade.volume),
  };
}
