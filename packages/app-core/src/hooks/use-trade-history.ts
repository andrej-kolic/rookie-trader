import { useCallback, useEffect, useRef, useState } from 'react';
import { streamTrades, type TradesQuery } from '../api/trade-history-api';
import type { HistoricalTrade } from '../domain/HistoricalTrade';
import {
  getNextDay,
  type TradeHistoryFilter,
} from '../domain/TradeHistoryFilter';
import { mapHistoricalTrade } from '../mappers/historical-trade-mapper';
import { toError } from '../utils/error-utils';

const TRADES_PER_REQUEST = 10_000;

/**
 * Loading stops at this many trades. Browsers limit how tall a scrolling area
 * can be, about 17.9 million pixels in Firefox, and this many rows of 29 pixels
 * take 14.5 million.
 */
export const MAX_TRADES = 500_000;

// Trades arrive in hundreds of small groups. Rendering each one would keep the
// browser busy, so the table is updated at most ten times per second.
const UPDATE_INTERVAL_MS = 100;

/** `later` adds trades at the end of the list, `earlier` at its start. */
type Direction = 'later' | 'earlier';

interface TradeHistory {
  /**
   * Trades from the start time on, oldest first. The array grows while trades
   * arrive, so read only the first `laterCount` of them.
   */
  later: readonly HistoricalTrade[];
  laterCount: number;
  /**
   * Trades before the time that was jumped to, newest first: `earlier[0]` is
   * the last trade before that time. Read only the first `earlierCount` of
   * them.
   */
  earlier: readonly HistoricalTrade[];
  earlierCount: number;
  /**
   * How many earlier trades to keep rows for. It is 10,000 as soon as they are
   * requested, and drops to 40 when the period turns out to have only 40.
   */
  earlierReserved: number;
  loading: Record<Direction, boolean>;
  error: Error | null;
  /**
   * Whether the period has more trades after the last or before the first one.
   */
  hasMore: Record<Direction, boolean>;
  /**
   * Milliseconds from the request to the first trade received, or `null` before
   * that. Loading more trades doesn't change it.
   */
  firstTradeMs: number | null;
}

const NOT_LOADED: TradeHistory = {
  later: [],
  laterCount: 0,
  earlier: [],
  earlierCount: 0,
  earlierReserved: 0,
  loading: { later: true, earlier: false },
  error: null,
  hasMore: { later: true, earlier: false },
  firstTradeMs: null,
};

/** The trades on one side of the start time. */
interface Side {
  /**
   * Trades are only added at the end: copying up to 500,000 of them is slow.
   */
  trades: HistoricalTrade[];
  /**
   * How many trades there are once the running or failed request is complete.
   */
  requested: number;
  loading: boolean;
  error: Error | null;
  hasMore: boolean;
}

const createSide = (hasMore: boolean): Side => ({
  trades: [],
  requested: 0,
  loading: false,
  error: null,
  hasMore,
});

/**
 * Loads the trades of a market and period in pieces of 10,000 and returns those
 * that have arrived so far. The first piece loads on its own. It starts at
 * `filter.at`, or at the start of the period without it. With `filter.at`, the
 * first piece of earlier trades loads at the same time.
 *
 * - `loadMore` requests the next piece in a direction. It does nothing while
 *   that direction is loading, when it has no more trades, at `MAX_TRADES` or
 *   after an error.
 * - `retry` requests the missing part of each failed piece. Trades that arrived
 *   before the error stay.
 *
 * A new filter stops the running requests and starts with an empty list and a
 * new `firstTradeMs`.
 */
export function useTradeHistory({ market, from, to, at }: TradeHistoryFilter) {
  const filterId = [market, from, to, at].join();
  const [result, setResult] = useState({ filterId, ...NOT_LOADED });
  const actions = useRef<{
    loadMore: (direction: Direction) => void;
    retry: () => void;
  } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const jumpTime = at && `${at}:00Z`;
    const later = createSide(true);
    const earlier = createSide(jumpTime !== undefined);
    const sides = { later, earlier };
    let firstTradeMs: number | null = null;

    const update = () => {
      if (signal.aborted) return;
      setResult({
        filterId,
        later: later.trades,
        laterCount: later.trades.length,
        earlier: earlier.trades,
        earlierCount: earlier.trades.length,
        earlierReserved: earlier.requested,
        loading: { later: later.loading, earlier: earlier.loading },
        error: later.error ?? earlier.error,
        hasMore: { later: later.hasMore, earlier: earlier.hasMore },
        firstTradeMs,
      });
    };

    const getQuery = (direction: Direction, limit: number): TradesQuery => {
      const query = { market, from, to: getNextDay(to), limit };
      const last = sides[direction].trades.at(-1);
      return direction === 'earlier' && jumpTime
        ? // No trade has the id 0, so this means everything before the jump time.
          { ...query, before: last ?? { time: jumpTime, id: 0 } }
        : { ...query, from: jumpTime ?? from, after: last };
    };

    let lastUpdate = 0;
    const load = async (direction: Direction) => {
      const side = sides[direction];
      if (side.loading || !side.hasMore) return;
      // After an error, only the missing part of the piece is requested.
      if (side.requested === side.trades.length) {
        side.requested += Math.min(
          TRADES_PER_REQUEST,
          MAX_TRADES - later.requested - earlier.requested,
        );
      }
      const limit = side.requested - side.trades.length;
      if (limit === 0) return;
      side.loading = true;
      side.error = null;
      update();
      const requestedAt = performance.now();

      try {
        for await (const rows of streamTrades(
          getQuery(direction, limit),
          signal,
        )) {
          firstTradeMs ??= performance.now() - requestedAt;
          side.trades.push(...rows.map(mapHistoricalTrade));
          if (Date.now() - lastUpdate >= UPDATE_INTERVAL_MS) {
            lastUpdate = Date.now();
            update();
          }
        }
        side.hasMore = side.trades.length === side.requested;
        side.requested = side.trades.length;
      } catch (error) {
        // When only the end of the response is lost, no trade is missing.
        if (side.trades.length < side.requested) side.error = toError(error);
      }
      side.loading = false;
      update();
    };

    actions.current = {
      loadMore: (direction) => {
        if (!sides[direction].error) void load(direction);
      },
      retry: () => {
        if (later.error) void load('later');
        if (earlier.error) void load('earlier');
      },
    };
    void load('later');
    void load('earlier');
    return () => {
      controller.abort();
    };
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- filterId restarts the load
  }, [market, from, to, at, filterId]);

  const loadMore = useCallback((direction: Direction) => {
    actions.current?.loadMore(direction);
  }, []);

  const retry = useCallback(() => {
    actions.current?.retry();
  }, []);

  // Right after a change, the result still belongs to the previous filter.
  const history: TradeHistory =
    result.filterId === filterId ? result : NOT_LOADED;
  return { ...history, loadMore, retry };
}
