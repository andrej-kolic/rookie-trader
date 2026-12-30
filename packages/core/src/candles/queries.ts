/**
 * TanStack Query definitions for candles: plain objects every client passes to
 * its own `QueryClient`, such as `useQuery(candleQueries.list('BTC/USD', 60))`
 * in React or `client.query(candleQueries.list('BTC/USD', 60))` in a CLI.
 */

import type { QueryObserverOptions } from '@tanstack/query-core';
import type { Candle } from './candle';
import { fetchOHLC, type OHLCInterval } from './candle-api';
import { mapOHLCResponse, mergeCandles } from './candle-mapper';

const MIN_REFRESH_MS = 10_000;
const MAX_REFRESH_MS = 5 * 60_000;

/**
 * Returns a quarter of the candle's length, between 10 seconds and 5 minutes:
 * 1-minute candles → 15 seconds, 1-hour candles → 5 minutes.
 */
function getRefreshMs(interval: OHLCInterval): number {
  const quarterMs = (interval * 60_000) / 4;
  return Math.max(MIN_REFRESH_MS, Math.min(quarterMs, MAX_REFRESH_MS));
}

export const candleQueries = {
  /**
   * The candles of a market, oldest first. The first request loads the newest
   * 721, and each refresh only the ones that are new or still changing.
   *
   * Without a `window`, as in a Node CLI, TanStack Query ignores
   * `refetchInterval` unless the client calls
   * `environmentManager.setIsServer(() => false)`.
   */
  list: (pair: string, interval: OHLCInterval) => {
    const queryKey = ['candles', pair, interval] as const;
    return {
      queryKey,
      queryFn: async ({ client }) => {
        const loaded = client.getQueryData<Candle[]>(queryKey) ?? [];
        // The last loaded candle was still changing, so the refresh starts at
        // the last finished one, which is the one before it.
        const since = loaded.at(-2)?.timestamp;
        const candles = mapOHLCResponse(await fetchOHLC(pair, interval, since));
        if (candles.length === 0) {
          throw new Error(`No candle data found for pair: ${pair}`);
        }
        return mergeCandles(loaded, candles);
      },
      refetchInterval: getRefreshMs(interval),
    } satisfies QueryObserverOptions<
      Candle[],
      Error,
      Candle[],
      Candle[],
      typeof queryKey
    >;
  },
};
