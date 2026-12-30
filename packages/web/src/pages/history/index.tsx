import React, { useState } from 'react';
import { HistoryFilters } from '../../features/trade-history/components/HistoryFilters';
import { TradeHistoryContainer } from '../../features/trade-history/components/TradeHistoryContainer';
import { PAIR_PARAM } from '../../features/markets/components/TradingPairSelectorContainer/use-trading-pair-url-sync';
import { parseTradeHistoryFilter } from '@repo/core';
import { pageHref, useRoute } from '../../hooks/use-route';

/**
 * Lists the past trades of a market and period that the user picks. The choice
 * is kept in the page address, so reload, links and the Back button work.
 * Without a choice, the page opens the market selected on the Trade page.
 */
export function HistoryPage(): React.JSX.Element {
  const { params } = useRoute();
  const [reloads, setReloads] = useState(0);
  const tradePair = new URLSearchParams(window.location.search).get(PAIR_PARAM);
  const filter = parseTradeHistoryFilter(params, tradePair);

  return (
    <main className="flex min-h-0 flex-col gap-4">
      <HistoryFilters
        value={filter}
        onChange={(next) => {
          const address = pageHref('history', next);
          if (address === pageHref('history', filter)) {
            // Jumping to the same time again, after scrolling away from it,
            // changes nothing in the filter. A new key starts the table again.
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
