import { useCallback, useMemo } from 'react';
import { isTradeable, type TradingPair, watchTradingPairs } from '@repo/core';
import { useStream } from '../../hooks/use-stream';

/**
 * Kraken's markets that can be traded now. `getPairById` finds any market, also
 * one that can't be traded.
 */
export function useTradingPairList() {
  const { data, loading, error } = useStream(watchTradingPairs());

  const pairs = useMemo(
    () => [...(data?.values() ?? [])].filter(isTradeable),
    [data],
  );

  const getPairById = useCallback(
    (pairId: string): TradingPair | null => data?.get(pairId) ?? null,
    [data],
  );

  return { pairs, loading, error, getPairById };
}
