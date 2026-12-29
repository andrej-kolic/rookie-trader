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

/** `later` adds trades at the end of the list, `earlier` at its start. */
type Direction = 'later' | 'earlier';

type TradeHistory = {
  /** Grows while trades arrive, so read only the first `tradeCount` of them. */
  trades: readonly HistoricalTrade[];
  tradeCount: number;
  /** How many of the trades came before the time that was jumped to. */
  earlierCount: number;
  loading: boolean;
  error: Error | null;
  /** Whether the period has more trades after the last or before the first one. */
  hasMore: Record<Direction, boolean>;
};

const NOT_LOADED: TradeHistory = {
  trades: [],
  tradeCount: 0,
  earlierCount: 0,
  loading: true,
  error: null,
  hasMore: { later: true, earlier: false },
};

/**
 * Loads the trades of a market and period in pieces of 10,000, oldest first, and
 * returns those that have arrived so far. The first piece loads on its own. It
 * starts at `filter.at`, or at the start of the period without it.
 *
 * - `loadMore` requests the next piece in a direction. It does nothing while one is
 *   loading, when there are no more trades, at `MAX_TRADES` or after an error.
 * - `retry` requests the failed piece again. Later trades that arrived before the
 *   error stay, and loading continues after them.
 *
 * A new filter stops the running request and starts with an empty list.
 */
export function useTradeHistory({ market, from, to, at }: TradeHistoryFilter) {
  const filterId = [market, from, to, at].join();
  const [result, setResult] = useState({ filterId, ...NOT_LOADED });
  const loadPiece = useRef<((direction: Direction) => Promise<void>) | null>(
    null,
  );
  const failedDirection = useRef<Direction>('later');

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const jumpTime = at && `${at}:00Z`;
    // Later trades are added to the same array: copying up to 500,000 of them on
    // every update is slow.
    let trades: HistoricalTrade[] = [];
    let earlierCount = 0;
    let loading = false;
    const hasMore = { later: true, earlier: jumpTime !== undefined };

    const update = (error: Error | null = null) => {
      if (signal.aborted) return;
      setResult({
        filterId,
        trades,
        tradeCount: trades.length,
        earlierCount,
        loading,
        error,
        hasMore: { ...hasMore },
      });
    };

    /** Adds trades while they arrive, and returns how many there were. */
    const loadLater = async (limit: number) => {
      const query = {
        market,
        from: jumpTime ?? from,
        to: getNextDay(to),
        limit,
        after: trades.at(-1),
      };
      let count = 0;
      let lastUpdate = 0;
      for await (const rows of streamTrades(query, signal)) {
        trades.push(...rows.map(mapHistoricalTrade));
        count += rows.length;
        if (Date.now() - lastUpdate >= UPDATE_INTERVAL_MS) {
          lastUpdate = Date.now();
          update();
        }
      }
      return count;
    };

    /**
     * Adds a whole piece at once, and returns how many trades there were. The
     * oldest trades arrive first, so until the end of the piece there is a gap
     * between them and the list.
     */
    const loadEarlier = async (limit: number, start: string) => {
      const query = {
        market,
        from,
        to: getNextDay(to),
        limit,
        // No trade has the id 0, so this means everything before the start time.
        before: trades[0] ?? { time: start, id: 0 },
      };
      const piece: HistoricalTrade[] = [];
      for await (const rows of streamTrades(query, signal)) {
        piece.push(...rows.map(mapHistoricalTrade));
      }
      // A new array, because the table can still be reading the old one, where the
      // same trade has another index.
      trades = piece.concat(trades);
      earlierCount += piece.length;
      return piece.length;
    };

    const load = async (direction: Direction) => {
      const limit = Math.min(TRADES_PER_REQUEST, MAX_TRADES - trades.length);
      if (loading || !hasMore[direction] || limit <= 0) return;
      loading = true;
      update();

      let failure: Error | null = null;
      try {
        const count =
          direction === 'earlier' && jumpTime
            ? await loadEarlier(limit, jumpTime)
            : await loadLater(limit);
        hasMore[direction] = count === limit;
      } catch (error) {
        failure = toError(error);
        if (!signal.aborted) failedDirection.current = direction;
      }
      loading = false;
      update(failure);
    };

    loadPiece.current = load;
    void load('later');
    return () => {
      controller.abort();
    };
  }, [market, from, to, at, filterId]);

  // Right after a change, the result still belongs to the previous filter.
  const { trades, tradeCount, earlierCount, loading, error, hasMore } =
    result.filterId === filterId ? result : NOT_LOADED;

  const retry = useCallback(() => {
    void loadPiece.current?.(failedDirection.current);
  }, []);

  const loadMore = useCallback(
    (direction: Direction) => {
      if (!error) void loadPiece.current?.(direction);
    },
    [error],
  );

  return {
    trades,
    tradeCount,
    earlierCount,
    loading,
    error,
    hasMore,
    loadMore,
    retry,
  };
}
