/**
 * History page route (`/history?market=BTC/USD&from=…&to=…&at=…`).
 * `history.lazy.tsx` imports its component from `src/pages/`, so it loads in
 * its own file.
 */

import { createFileRoute } from '@tanstack/react-router';
import type { TradeHistorySearch } from '@repo/core';

const text = (value: unknown) =>
  typeof value === 'string' ? value : undefined;

export const Route = createFileRoute('/history')({
  // Wrong values stay in the address; the page shows the defaults for them.
  validateSearch: ({
    market,
    from,
    to,
    at,
  }: Record<string, unknown>): TradeHistorySearch => ({
    market: text(market),
    from: text(from),
    to: text(to),
    at: text(at),
  }),
});
