import { createStore } from 'zustand/vanilla';
import { toError } from '../error-utils';
import type { HistoricalTrade } from './historical-trade';
import { mapHistoricalTrade } from './historical-trade-mapper';
import { getNextDay, type TradeHistoryFilter } from './trade-history-filter';
import { streamTrades, type TradesQuery } from './trade-history-api';

const TRADES_PER_REQUEST = 10_000;

/** `later` adds trades at the end of the list, `earlier` at its start. */
type Direction = 'later' | 'earlier';

export interface TradeHistoryState {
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

/** The state to show before `createTradeHistory` is called. */
export const NO_TRADE_HISTORY: TradeHistoryState = {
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

interface TradeHistoryOptions {
  /**
   * Loading stops at this many trades, earlier and later ones together. There
   * is no limit by default, but more trades load only when `loadMore` is
   * called.
   */
  maxTrades?: number;
  /**
   * Shortest time between two updates while trades arrive, 100 ms by default,
   * because they arrive in hundreds of small groups. The start and end of a
   * request always update the state. Pass 0 to get an update for each group,
   * for example in a trading bot.
   */
  intervalMs?: number;
}

/** The trades on one side of the start time. */
interface Side {
  /**
   * Trades are only added at the end: copying hundreds of thousands of them is
   * slow.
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
 * Loads the trades of a market and period from the backend at `baseUrl`, in
 * pieces of 10,000. The first piece loads at once. It starts at `filter.at`, or
 * at the start of the period without it. With `filter.at`, the first piece of
 * earlier trades loads at the same time.
 *
 * ```ts
 * const history = createTradeHistory('https://api.example.com', {
 *   market: 'BTC/USD',
 *   from: '2026-03-01',
 *   to: '2026-03-31',
 * });
 * history.subscribe(({ laterCount }) => console.log(laterCount));
 * history.loadMore('later');
 * history.stop();
 * ```
 */
export function createTradeHistory(
  baseUrl: string,
  { market, from, to, at }: TradeHistoryFilter,
  { maxTrades = Infinity, intervalMs = 100 }: TradeHistoryOptions = {},
) {
  const store = createStore<TradeHistoryState>()(() => NO_TRADE_HISTORY);
  const controller = new AbortController();
  const { signal } = controller;
  const jumpTime = at && `${at}:00Z`;
  const later = createSide(true);
  const earlier = createSide(jumpTime !== undefined);
  const sides = { later, earlier };
  let firstTradeMs: number | null = null;
  let lastUpdate = 0;

  const update = () => {
    if (signal.aborted) return;
    store.setState({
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

  const load = async (direction: Direction) => {
    const side = sides[direction];
    if (signal.aborted || side.loading || !side.hasMore) return;
    // After an error, only the missing part of the piece is requested.
    if (side.requested === side.trades.length) {
      side.requested += Math.min(
        TRADES_PER_REQUEST,
        maxTrades - later.requested - earlier.requested,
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
        baseUrl,
        getQuery(direction, limit),
        signal,
      )) {
        firstTradeMs ??= performance.now() - requestedAt;
        side.trades.push(...rows.map(mapHistoricalTrade));
        if (Date.now() - lastUpdate >= intervalMs) {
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

  void load('later');
  void load('earlier');

  return {
    getState: store.getState,
    /**
     * Calls the listener with each new state, and returns a function that
     * removes it.
     */
    subscribe: store.subscribe,
    /**
     * Requests the next piece in a direction. It does nothing while that
     * direction is loading, when it has no more trades, at `maxTrades`, after
     * an error or after `stop`.
     */
    loadMore: (direction: Direction) => {
      if (!sides[direction].error) void load(direction);
    },
    /**
     * Requests the missing part of each failed piece. Trades that arrived
     * before the error stay.
     */
    retry: () => {
      if (later.error) void load('later');
      if (earlier.error) void load('earlier');
    },
    /** Aborts the running requests. The state never changes after it. */
    stop: () => {
      controller.abort();
    },
  };
}
