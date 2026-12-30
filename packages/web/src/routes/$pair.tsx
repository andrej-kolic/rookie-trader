/**
 * Trade page route: `/BTC-USD` opens the pair `BTC/USD`. `$pair.lazy.tsx`
 * imports its component from `src/pages/`, so it loads in its own file.
 */

import { createFileRoute, notFound } from '@tanstack/react-router';
import { isPairLike, toAddressPart, toPair } from '../app/pair-address';

export const Route = createFileRoute('/$pair')({
  params: {
    parse: ({ pair }) => ({ pair: toPair(pair) }),
    stringify: ({ pair }) => ({ pair: toAddressPart(pair) }),
  },
  // Every address with one part, such as /nopage, arrives here.
  beforeLoad: ({ params }) => {
    if (!isPairLike(params.pair)) notFound({ throw: true });
  },
});
