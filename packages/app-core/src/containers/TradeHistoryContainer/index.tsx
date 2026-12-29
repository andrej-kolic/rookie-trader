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
// The next trades load this many rows before the end, so scrolling rarely has to wait.
const LOAD_AHEAD_ROWS = 2000;

/** Shows the past trades of a market and period, and loads more while scrolling. */
export function TradeHistoryContainer({
  filter,
}: {
  filter: TradeHistoryFilter;
}): React.JSX.Element {
  const { trades, tradeCount, loading, error, complete, loadMore, retry } =
    useTradeHistory(filter);
  const lastRow = useRef(0);
  const s = tradeHistory();

  const loadMoreNearEnd = () => {
    if (lastRow.current >= tradeCount - LOAD_AHEAD_ROWS) loadMore();
  };

  // Scrolling alone is not enough: someone can already be waiting at the end when
  // a piece finishes, and then no scroll event follows.
  useEffect(() => {
    if (tradeCount === 0) lastRow.current = 0;
    else if (!loading) loadMoreNearEnd();
  });

  const getRow: TradeHistoryTableProps['getRow'] = (index) => {
    const trade = trades[index];
    if (!trade) throw new Error(`There is no trade ${index}`);
    return formatTrade(trade, filter.market);
  };

  const count = `${tradeCount.toLocaleString()} ${tradeCount === 1 ? 'trade' : 'trades'}`;
  let status = `First ${count}, scroll for more`;
  if (loading) status = `Loading… ${count}`;
  else if (error) status = count;
  else if (complete) status = `All ${count}`;
  else if (tradeCount >= MAX_TRADES) {
    status = `First ${count}. To see later ones, pick a later first day.`;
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
            rowCount={tradeCount}
            getRow={getRow}
            onLastRowChange={(index) => {
              lastRow.current = index;
              loadMoreNearEnd();
            }}
          />
        )}
        {tradeCount === 0 && loading && <WaitingMessage />}
        {tradeCount === 0 && !loading && !error && (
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
