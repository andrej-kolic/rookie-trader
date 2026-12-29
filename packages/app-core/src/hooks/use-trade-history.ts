import { useCallback, useEffect, useRef, useState } from 'react';
import { streamTrades } from '../api/trade-history-api';
import type { HistoricalTrade } from '../domain/HistoricalTrade';
import {
  getNextDay,
  type TradeHistoryFilter,
} from '../domain/TradeHistoryFilter';
import { mapHistoricalTrade } from '../mappers/historical-trade-mapper';
import { toError } from '../utils/error-utils';

const TRADES_PER_REQUEST = 10_000;

/**
 * Loading stops at this many trades. Browsers limit how tall a scrolling area can
 * be, about 17.9 million pixels in Firefox, and this many rows of 29 pixels take
 * 14.5 million.
 */
export const MAX_TRADES = 500_000;

// Trades arrive in hundreds of small groups. Rendering each one would keep the
// browser busy, so the table is updated at most ten times per second.
const UPDATE_INTERVAL_MS = 100;

type TradeHistory = {
  /** Grows while trades arrive, so read only the first `tradeCount` of them. */
  trades: readonly HistoricalTrade[];
  tradeCount: number;
  loading: boolean;
  error: Error | null;
  /** True when the period has no more trades. */
  complete: boolean;
};

const NOT_LOADED: TradeHistory = {
  trades: [],
  tradeCount: 0,
  loading: true,
  error: null,
  complete: false,
};

/**
 * Loads the trades of a market and period in pieces of 10,000, oldest first, and
 * returns those that have arrived so far. The first piece loads on its own.
 *
 * - `loadMore` requests the next piece. It does nothing while one is loading, at
 *   the end of the period, at `MAX_TRADES` or after an error.
 * - `retry` continues after an error, from the last trade that arrived.
 *
 * A new market or period stops the running request and starts with an empty list.
 */
export function useTradeHistory({ market, from, to }: TradeHistoryFilter) {
  const filterId = [market, from, to].join();
  const [result, setResult] = useState({ filterId, ...NOT_LOADED });
  const loadNextPiece = useRef<(() => Promise<void>) | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    // One growing array: copying up to 500,000 trades on every update is slow.
    const trades: HistoricalTrade[] = [];
    let loading = false;
    let complete = false;

    const update = (error: Error | null = null) => {
      if (signal.aborted) return;
      setResult({
        filterId,
        trades,
        tradeCount: trades.length,
        loading,
        error,
        complete,
      });
    };

    const load = async () => {
      if (loading || complete || trades.length >= MAX_TRADES) return;
      loading = true;
      update();

      const countBefore = trades.length;
      let lastUpdate = 0;
      let failure: Error | null = null;
      try {
        const query = {
          market,
          from,
          to: getNextDay(to),
          limit: TRADES_PER_REQUEST,
          after: trades.at(-1),
        };
        for await (const rows of streamTrades(query, signal)) {
          trades.push(...rows.map(mapHistoricalTrade));
          if (Date.now() - lastUpdate >= UPDATE_INTERVAL_MS) {
            lastUpdate = Date.now();
            update();
          }
        }
        complete = trades.length - countBefore < TRADES_PER_REQUEST;
      } catch (error) {
        failure = toError(error);
      }
      loading = false;
      update(failure);
    };

    loadNextPiece.current = load;
    void load();
    return () => {
      controller.abort();
    };
  }, [market, from, to, filterId]);

  // Right after a change, the result still belongs to the previous filter.
  const { trades, tradeCount, loading, error, complete } =
    result.filterId === filterId ? result : NOT_LOADED;

  const retry = useCallback(() => {
    void loadNextPiece.current?.();
  }, []);

  const loadMore = useCallback(() => {
    if (!error) void loadNextPiece.current?.();
  }, [error]);

  return { trades, tradeCount, loading, error, complete, loadMore, retry };
}
