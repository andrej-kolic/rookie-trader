import React, { useEffect, useState } from 'react';
import {
  Button,
  TradeHistoryTable,
  type TradeHistoryTableProps,
} from '@repo/ui';
import type { TradeHistoryFilter } from '../../domain/TradeHistoryFilter';
import {
  TRADES_PER_REQUEST,
  useTradeHistory,
} from '../../hooks/use-trade-history';
import { formatTrade } from './format';
import { tradeHistory } from './styles';

const SLOW_AFTER_MS = 3000;

/** Shows the past trades of a market and period while they arrive. */
export function TradeHistoryContainer({
  filter,
}: {
  filter: TradeHistoryFilter;
}): React.JSX.Element {
  const { trades, loading, error, retry } = useTradeHistory(filter);
  const s = tradeHistory();
  const count = `${trades.length.toLocaleString()} ${trades.length === 1 ? 'trade' : 'trades'}`;

  const getRow: TradeHistoryTableProps['getRow'] = (index) => {
    const trade = trades[index];
    if (!trade) throw new Error(`There is no trade ${index}`);
    return formatTrade(trade, filter.market);
  };

  let status = `All ${count}`;
  if (loading) status = `Loading… ${count}`;
  else if (error) status = count;
  else if (trades.length >= TRADES_PER_REQUEST) status = `First ${count}`;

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
        {trades.length > 0 && (
          <TradeHistoryTable rowCount={trades.length} getRow={getRow} />
        )}
        {trades.length === 0 && loading && <WaitingMessage />}
        {trades.length === 0 && !loading && !error && (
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
