/**
 * The start address (`/`) has no page of its own: it opens Trade. It is also
 * where links from before the pages had addresses arrive:
 *
 * - `/?pair=ETH/USD` → `/ETH-USD`
 * - `/#/history?market=BTC/USD` → `/history?market=BTC/USD`
 * - `/?pair=ETH/USD#/history` → `/history?market=ETH/USD`
 */

import { createFileRoute, redirect } from '@tanstack/react-router';
import { isPairLike } from '../app/pair-address';
import { parseSearch } from '../app/search-params';
import { getLastPair } from '../stores/trading';

export const Route = createFileRoute('/')({
  validateSearch: ({
    pair,
  }: Record<string, unknown>): { pair?: string | undefined } => ({
    pair: typeof pair === 'string' && isPairLike(pair) ? pair : undefined,
  }),
  beforeLoad: ({ search: { pair }, location }) => {
    const [oldPage, oldSearch = ''] = location.hash.split('?');
    if (oldPage === '/history') {
      redirect({
        to: '/history',
        search: { ...(pair && { market: pair }), ...parseSearch(oldSearch) },
        replace: true,
        throw: true,
      });
    }
    redirect({
      to: '/$pair',
      params: { pair: pair ?? getLastPair() },
      replace: true,
      throw: true,
    });
  },
});
