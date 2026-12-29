import { useCallback, useEffect, useState } from 'react';
import { streamTrades } from '../api/trade-history-api';
import type { HistoricalTrade } from '../domain/HistoricalTrade';
import {
  getNextDay,
  type TradeHistoryFilter,
} from '../domain/TradeHistoryFilter';
import { mapHistoricalTrade } from '../mappers/historical-trade-mapper';
import { toError } from '../utils/error-utils';

export const TRADES_PER_REQUEST = 10_000;

// Trades arrive in hundreds of small groups. Rendering each one would keep the
// browser busy, so the table is updated at most ten times per second.
const UPDATE_INTERVAL_MS = 100;

type TradeHistory = {
  trades: readonly HistoricalTrade[];
  loading: boolean;
  error: Error | null;
};

const NOT_LOADED: TradeHistory = { trades: [], loading: true, error: null };

/**
 * Loads the first trades of a market and period, and returns those that have
 * arrived so far. A new market or period stops the running request and starts
 * with an empty list. After an error, the arrived trades stay until `retry`.
 */
export function useTradeHistory({ market, from, to }: TradeHistoryFilter) {
  const [attempt, setAttempt] = useState(0);
  const requestId = [market, from, to, attempt].join();
  const [result, setResult] = useState({ requestId, ...NOT_LOADED });

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const trades: HistoricalTrade[] = [];

    const update = (loading: boolean, error: Error | null = null) => {
      if (signal.aborted) return;
      setResult({ requestId, trades: [...trades], loading, error });
    };

    const load = async () => {
      let lastUpdate = 0;
      try {
        const query = {
          market,
          from,
          to: getNextDay(to),
          limit: TRADES_PER_REQUEST,
        };
        for await (const rows of streamTrades(query, signal)) {
          trades.push(...rows.map(mapHistoricalTrade));
          if (Date.now() - lastUpdate >= UPDATE_INTERVAL_MS) {
            lastUpdate = Date.now();
            update(true);
          }
        }
        update(false);
      } catch (error) {
        update(false, toError(error));
      }
    };

    void load();
    return () => {
      controller.abort();
    };
  }, [market, from, to, requestId]);

  const retry = useCallback(() => {
    setAttempt((previous) => previous + 1);
  }, []);

  // Right after a change, the result still belongs to the previous request.
  const { trades, loading, error } =
    result.requestId === requestId ? result : NOT_LOADED;
  return { trades, loading, error, retry };
}
