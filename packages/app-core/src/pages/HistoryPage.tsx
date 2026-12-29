import React from 'react';
import { HistoryFilters } from '../components/HistoryFilters';
import { parseTradeHistoryFilter } from '../domain/TradeHistoryFilter';
import { pageHref, useRoute } from '../hooks/use-route';

/**
 * Lets the user pick a market and a period of past trades. The choice is kept in
 * the page address, so reload, links and the Back button work.
 */
export function HistoryPage(): React.JSX.Element {
  const { params } = useRoute();

  return (
    <main className="flex min-h-0 flex-col gap-4">
      <HistoryFilters
        value={parseTradeHistoryFilter(params)}
        onChange={(filter) => {
          window.location.hash = pageHref('history', filter);
        }}
      />
      <div className="flex flex-1 items-center justify-center rounded-lg border border-border bg-surface p-4 text-sm text-dim">
        The trades table is not built yet.
      </div>
    </main>
  );
}
