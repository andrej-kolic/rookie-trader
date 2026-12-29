import React from 'react';
import { HistoryFilters } from '../components/HistoryFilters';
import { TradeHistoryContainer } from '../containers/TradeHistoryContainer';
import { parseTradeHistoryFilter } from '../domain/TradeHistoryFilter';
import { pageHref, useRoute } from '../hooks/use-route';

/**
 * Lists the past trades of a market and period that the user picks. The choice is kept in
 * the page address, so reload, links and the Back button work.
 */
export function HistoryPage(): React.JSX.Element {
  const { params } = useRoute();
  const filter = parseTradeHistoryFilter(params);

  return (
    <main className="flex min-h-0 flex-col gap-4">
      <HistoryFilters
        value={filter}
        onChange={(next) => {
          window.location.hash = pageHref('history', next);
        }}
      />
      <TradeHistoryContainer filter={filter} />
    </main>
  );
}
