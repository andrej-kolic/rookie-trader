import { useEffect, useState, useSyncExternalStore } from 'react';
import {
  createTradeHistory,
  NO_TRADE_HISTORY,
  type TradeHistoryFilter,
} from '@repo/core';
import { apiBaseUrl } from '../../config/api';

/**
 * Loading stops at this many trades. Browsers limit how tall a scrolling area
 * can be, about 17.9 million pixels in Firefox, and this many rows of 29 pixels
 * take 14.5 million.
 */
export const MAX_TRADES = 500_000;

const NOT_STARTED: ReturnType<typeof createTradeHistory> = {
  getState: () => NO_TRADE_HISTORY,
  subscribe: () => () => undefined,
  loadMore: () => undefined,
  retry: () => undefined,
  stop: () => undefined,
};

/**
 * Loads the trades of a market and period while the component is mounted, and
 * returns those that have arrived so far. `loadMore('later')` and
 * `loadMore('earlier')` request the next 10,000, and `retry` requests what is
 * missing after an error.
 *
 * A new filter stops the running requests and starts with an empty list and a
 * new `firstTradeMs`.
 */
export function useTradeHistory({ market, from, to, at }: TradeHistoryFilter) {
  const filterId = [market, from, to, at].join();
  const [started, setStarted] = useState({ filterId, history: NOT_STARTED });

  useEffect(() => {
    const history = createTradeHistory(
      apiBaseUrl,
      { market, from, to, at },
      { maxTrades: MAX_TRADES },
    );
    // oxlint-disable-next-line react/set-state-in-effect -- creating it sends requests, which must not happen during render
    setStarted({ filterId, history });
    return history.stop;
  }, [market, from, to, at, filterId]);

  // Right after a change, the history still belongs to the previous filter.
  const { getState, subscribe, loadMore, retry } =
    started.filterId === filterId ? started.history : NOT_STARTED;
  const state = useSyncExternalStore(subscribe, getState);
  return { ...state, loadMore, retry };
}
