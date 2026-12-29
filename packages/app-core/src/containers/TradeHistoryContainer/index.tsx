import React, { useEffect, useRef, useState } from 'react';
import {
  Button,
  TradeHistoryTable,
  type TradeHistoryTableProps,
} from '@repo/ui';
import type { TradeHistoryFilter } from '../../domain/TradeHistoryFilter';
import { MAX_TRADES, useTradeHistory } from '../../hooks/use-trade-history';
import { formatTrade } from './format';
import { tradeHistory } from './styles';

const SLOW_AFTER_MS = 3000;
// The next trades load this many rows before the edge, so scrolling rarely has to wait.
const LOAD_AHEAD_ROWS = 2000;

/** Shows the past trades of a market and period, and loads more while scrolling. */
export function TradeHistoryContainer({
  filter,
}: {
  filter: TradeHistoryFilter;
}): React.JSX.Element {
  const {
    trades,
    tradeCount,
    earlierCount,
    loading,
    error,
    hasMore,
    loadMore,
    retry,
  } = useTradeHistory(filter);
  // Row 1 is the first trade of the period, or the first one after a jump. Trades
  // before the jump are numbered 0, -1, -2 and so on.
  const firstRow = 1 - earlierCount;
  const lastRow = firstRow + tradeCount - 1;
  const drawnRows = useRef({ first: 1, last: 1 });
  const s = tradeHistory();

  const loadMoreNearEdge = () => {
    const { first, last } = drawnRows.current;
    if (hasMore.later && last > lastRow - LOAD_AHEAD_ROWS) loadMore('later');
    else if (hasMore.earlier && first < firstRow + LOAD_AHEAD_ROWS) {
      loadMore('earlier');
    }
  };

  // Scrolling alone is not enough: someone can already be waiting at the end when
  // a piece finishes, and then no scroll event follows.
  useEffect(() => {
    if (tradeCount === 0) drawnRows.current = { first: 1, last: 1 };
    if (!loading) loadMoreNearEdge();
  });

  const getRow: TradeHistoryTableProps['getRow'] = (rowNumber) => {
    const trade = trades[rowNumber - firstRow];
    if (!trade) throw new Error(`There is no trade in row ${rowNumber}`);
    return formatTrade(trade, filter.market);
  };

  const count = `${tradeCount.toLocaleString()} ${tradeCount === 1 ? 'trade' : 'trades'}`;
  const isAll = !hasMore.later && !hasMore.earlier;
  // After a jump, the list no longer starts with the first trade of the period.
  const loaded = filter.at ? count : `First ${count}`;
  let status = `${loaded}, scroll for more`;
  if (loading) status = `Loading… ${count}`;
  else if (error) status = count;
  else if (isAll) status = `All ${count}`;
  else if (tradeCount >= MAX_TRADES) {
    status = `${loaded}. To see others, jump to another time.`;
  }

  return (
    <section className={s.root()} aria-label="Past trades">
      <div className={s.status()}>
        <span role="status">{status}</span>
        {error && (
          <>
            <span role="alert" className={s.error()}>
              {error.message}
            </span>
            <Button size="sm" onClick={retry}>
              Retry
            </Button>
          </>
        )}
      </div>
      <div className={s.content()}>
        {tradeCount > 0 && (
          <TradeHistoryTable
            firstRow={firstRow}
            rowCount={tradeCount}
            getRow={getRow}
            onDrawnRowsChange={(first, last) => {
              drawnRows.current = { first, last };
              loadMoreNearEdge();
            }}
          />
        )}
        {tradeCount === 0 && loading && <WaitingMessage />}
        {tradeCount === 0 && !loading && !error && isAll && (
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
