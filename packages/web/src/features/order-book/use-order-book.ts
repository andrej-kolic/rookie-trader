import { useMemo } from 'react';
import { type OrderBookDepth, watchOrderBook } from '@repo/core';
import { useStream } from '../../hooks/use-stream';

/**
 * The live order book of a market, such as `BTC/USD`, with `depth` price levels
 * per side. Without a symbol nothing is loaded.
 */
export function useOrderBook(symbol: string | null, depth: OrderBookDepth) {
  const { data, loading, error } = useStream(
    useMemo(
      () => (symbol ? watchOrderBook(symbol, depth) : null),
      [symbol, depth],
    ),
  );
  return { orderBook: data, loading, error };
}
