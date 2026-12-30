import React, { useEffect, useRef, useState } from 'react';
import {
  Button,
  TradeHistoryTable,
  type TradeHistoryTableProps,
} from '@repo/ui';
import type { TradeHistoryFilter } from '@repo/core';
import { useTradeCount } from '../../use-trade-count';
import { MAX_TRADES, useTradeHistory } from '../../use-trade-history';
import { formatTrade } from './format';
import { tradeHistory } from './styles';
import { TradeHistoryStats } from './TradeHistoryStats';

const SLOW_AFTER_MS = 3000;
// The next trades load this many rows before the edge, so scrolling rarely has
// to wait.
const LOAD_AHEAD_ROWS = 2000;
const ROWS_TO_FILL_SCREEN = 100;

/**
 * Shows the past trades of a market and period, and loads more while scrolling.
 */
export function TradeHistoryContainer({
  filter,
}: {
  filter: TradeHistoryFilter;
}): React.JSX.Element {
  const {
    later,
    laterCount,
    earlier,
    earlierCount,
    earlierReserved,
    loading,
    error,
    hasMore,
    firstTradeMs,
    loadMore,
    retry,
  } = useTradeHistory(filter);
  const {
    total,
    loading: isTotalLoading,
    retry: retryTotal,
  } = useTradeCount(filter);
  const tradeCount = earlierCount + laterCount;
  const isLoading = loading.later || loading.earlier;
  const [wasTableShown, setWasTableShown] = useState(false);
  const drawnRows = useRef({ first: 1, last: 1 });
  const s = tradeHistory({ hasError: error !== null });

  const loadMoreNearEdge = () => {
    const { first, last } = drawnRows.current;
    if (hasMore.later && last > laterCount - LOAD_AHEAD_ROWS) loadMore('later');
    if (hasMore.earlier && first < 1 - earlierCount + LOAD_AHEAD_ROWS) {
      loadMore('earlier');
    }
  };

  // Scrolling alone is not enough: someone can already be waiting at the end
  // when a piece finishes, and then no scroll event follows.
  useEffect(() => {
    if (tradeCount === 0) drawnRows.current = { first: 1, last: 1 };
    loadMoreNearEdge();
  });

  // Row 1 is the first trade of the period, or the first one after a jump.
  // Trades before the jump are numbered 0, -1, -2 and so on.
  const getRow: TradeHistoryTableProps['getRow'] = (rowNumber) => {
    const trade = rowNumber >= 1 ? later[rowNumber - 1] : earlier[-rowNumber];
    return trade ? formatTrade(trade, filter.market) : null;
  };

  const rowCount = earlierReserved + laterCount;
  // The table can place row 1 near the top only when the rows below it fill the
  // screen, so after a jump it waits for them. Once shown, it stays, so that
  // Retry doesn't hide trades that arrived.
  const enoughRows = filter.at ? ROWS_TO_FILL_SCREEN : 1;
  const showTable =
    tradeCount > 0 &&
    (laterCount >= enoughRows || !loading.later || wasTableShown);
  // A new filter starts without trades, which sets this back to false.
  if (showTable !== wasTableShown) setWasTableShown(showTable);

  const isAll = !hasMore.later && !hasMore.earlier;
  let status = '';
  if (!isLoading && !error && tradeCount > 0) {
    if (isAll) status = 'All trades loaded';
    else if (tradeCount >= MAX_TRADES) {
      status = 'To see others, jump to another time.';
    }
  }

  return (
    <section className={s.root()} aria-label="Past trades">
      <div className={s.header()}>
        <TradeHistoryStats
          loadedCount={tradeCount}
          isLoading={isLoading}
          total={total}
          isTotalLoading={isTotalLoading}
          firstTradeMs={firstTradeMs}
        />
        <span role="status" className={s.status()}>
          {/* Without the table, the message below says it on screen. */}
          {isLoading ? (
            <span className={showTable ? undefined : 'sr-only'}>Loading…</span>
          ) : (
            status
          )}
        </span>
        {error && (
          <>
            <span role="alert" className={s.error()}>
              {error.message}
            </span>
            <Button
              size="sm"
              onClick={() => {
                retry();
                retryTotal();
              }}
            >
              Retry
            </Button>
          </>
        )}
      </div>
      <div className={s.content()}>
        {showTable && (
          <TradeHistoryTable
            firstRow={1 - earlierReserved}
            rowCount={rowCount}
            highlightedRow={filter.at ? 1 : undefined}
            getRow={getRow}
            onDrawnRowsChange={(first, last) => {
              drawnRows.current = { first, last };
              loadMoreNearEdge();
            }}
          />
        )}
        {!showTable && isLoading && <WaitingMessage />}
        {tradeCount === 0 && !isLoading && !error && isAll && (
          <p className={s.message()}>No trades in this period.</p>
        )}
      </div>
    </section>
  );
}

function WaitingMessage() {
  const [isSlow, setIsSlow] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsSlow(true);
    }, SLOW_AFTER_MS);
    return () => {
      clearTimeout(timer);
    };
  }, []);

  return (
    <p className={tradeHistory().message()}>
      {isSlow
        ? 'Still loading. After a quiet period the database needs about 20 seconds to wake up.'
        : 'Loading trades…'}
    </p>
  );
}
