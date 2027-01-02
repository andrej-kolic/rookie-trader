/**
 * TanStack Query definitions for past trades: plain objects every client passes
 * to its own `QueryClient`, such as
 * `useQuery(tradeHistoryQueries.count(baseUrl, filter))` in React. The trades
 * themselves arrive as a stream, through `createTradeHistory`.
 */

import type { QueryObserverOptions } from '@tanstack/query-core';
import { countTrades } from './trade-history-api';
import { getNextDay, type TradeHistoryFilter } from './trade-history-filter';

export const tradeHistoryQueries = {
  /**
   * How many trades a market has in a period, such as 17,358,731. A jump within
   * the period (`at`) keeps the total.
   */
  count: (baseUrl: string, { market, from, to }: TradeHistoryFilter) =>
    ({
      queryKey: ['trade-count', baseUrl, market, from, to],
      queryFn: ({ signal }) =>
        countTrades(baseUrl, { market, from, to: getNextDay(to) }, signal),
      // The stored days are all in the past, so a total never changes.
      staleTime: Infinity,
    }) satisfies QueryObserverOptions<number>,
};
