import React, { useState } from 'react';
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
  const [reloads, setReloads] = useState(0);
  const filter = parseTradeHistoryFilter(params);

  return (
    <main className="flex min-h-0 flex-col gap-4">
      <HistoryFilters
        value={filter}
        onChange={(next) => {
          const address = pageHref('history', next);
          if (address === window.location.hash) {
            // Jumping to the same time again, after scrolling away from it, changes
            // no address. A new key starts the table again.
            setReloads(reloads + 1);
          } else {
            window.location.hash = address;
          }
        }}
      />
      <TradeHistoryContainer key={reloads} filter={filter} />
    </main>
  );
}
