import { useState } from 'react';
import { getRouteApi, useRouter } from '@tanstack/react-router';
import { parseTradeHistoryFilter, type TradeHistoryFilter } from '@repo/core';
import { HistoryFilters } from '../../features/trade-history/components/HistoryFilters';
import { TradeHistoryContainer } from '../../features/trade-history/components/TradeHistoryContainer';

const route = getRouteApi('/history');

const isSameFilter = (a: TradeHistoryFilter, b: TradeHistoryFilter) =>
  a.market === b.market && a.from === b.from && a.to === b.to && a.at === b.at;

/**
 * Lists the past trades of a market and period that the user picks. The choice
 * is kept in the page address, so reload, links and the Back button work.
 */
export function HistoryPage() {
  const filter = parseTradeHistoryFilter(route.useSearch());
  const navigate = route.useNavigate();
  const router = useRouter();
  const [reloads, setReloads] = useState(0);

  return (
    <main
      className="flex min-h-0 min-w-0 flex-col gap-4"
      data-testid="history-page"
    >
      <HistoryFilters
        value={filter}
        onChange={(next) => {
          // After a click on Trade, this page stays until Trade's file arrives.
          // A new period applied in that time would cancel the click.
          if (router.state.location.pathname !== route.id) return;
          if (isSameFilter(next, filter)) {
            // Jumping to the same time again, after scrolling away from it,
            // changes nothing in the filter. A new key starts the table again.
            setReloads(reloads + 1);
          } else {
            void navigate({ search: next });
          }
        }}
      />
      <TradeHistoryContainer key={reloads} filter={filter} />
    </main>
  );
}
