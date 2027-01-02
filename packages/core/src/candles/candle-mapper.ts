import type { PublicRestTypes } from 'ts-kraken';
import type { Candle } from './candle';

type OHLCEntry = [
  time: number,
  open: string,
  high: string,
  low: string,
  close: string,
  vwap: string,
  volume: string,
  count: number,
];

const mapCandle = (entry: OHLCEntry): Candle => ({
  timestamp: entry[0],
  open: parseFloat(entry[1]),
  high: parseFloat(entry[2]),
  low: parseFloat(entry[3]),
  close: parseFloat(entry[4]),
  vwap: parseFloat(entry[5]),
  volume: parseFloat(entry[6]),
  tradeCount: entry[7],
});

/**
 * Returns the candles of Kraken's answer, oldest first. The last one is still
 * changing.
 */
export function mapOHLCResponse(
  result: PublicRestTypes.PublicRestEndpoints.OHLC.Result,
): Candle[] {
  // Extract pair key (first key that isn't 'last')
  const pairKey = Object.keys(result).find((key) => key !== 'last');

  if (!pairKey) {
    return [];
  }

  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- ts-kraken types every key alike
  const entries = result[
    pairKey as keyof typeof result
  ] as unknown as OHLCEntry[];

  return Array.isArray(entries) ? entries.map(mapCandle) : [];
}

/**
 * Maximum number of candles to keep in memory
 * Prevents unbounded memory growth during auto-refresh
 */
const MAX_CANDLES = 1000;

/**
 * Adds the candles of a refresh to the loaded ones, and replaces those that
 * changed: 10:00, 10:01 + 10:01, 10:02 → 10:00, 10:01, 10:02.
 *
 * Kraken sends at most the newest 721 candles, so after a long pause the new
 * ones can start later than the loaded ones end. Then only the new ones are
 * returned, because the chart would otherwise join the two across the hole.
 */
export function mergeCandles(
  existing: Candle[],
  newCandles: Candle[],
): Candle[] {
  const lastLoaded = existing.at(-1);
  const firstNew = newCandles[0];
  if (lastLoaded && firstNew && firstNew.timestamp > lastLoaded.timestamp) {
    return newCandles;
  }

  const candleMap = new Map(existing.map((c) => [c.timestamp, c]));

  // Update or add new candles
  newCandles.forEach((c) => candleMap.set(c.timestamp, c));

  // Return sorted by timestamp ascending
  const sorted = Array.from(candleMap.values());
  sorted.sort((a, b) => a.timestamp - b.timestamp);

  // Keep only the most recent MAX_CANDLES to prevent unbounded memory growth
  // This implements a sliding window that removes old candles
  if (sorted.length > MAX_CANDLES) {
    return sorted.slice(-MAX_CANDLES);
  }

  return sorted;
}
