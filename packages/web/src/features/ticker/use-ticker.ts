import { useMemo } from 'react';
import { watchTicker } from '@repo/core';
import { useStream } from '../../hooks/use-stream';

/**
 * The live ticker of a market, such as `BTC/USD`. Without a symbol nothing is
 * loaded.
 */
export function useTicker(symbol: string | null) {
  const { data, loading, error } = useStream(
    useMemo(() => (symbol ? watchTicker(symbol) : null), [symbol]),
  );
  return { ticker: data, loading, error };
}
