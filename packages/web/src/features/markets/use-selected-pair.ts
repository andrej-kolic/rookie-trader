import { useEffect } from 'react';
import type { TradingPair } from '@repo/core';
import { useTradingStore } from '../../stores/trading';

interface UseSelectedPairOptions {
  /** The pair to select, such as `BTC/USD`. */
  pair: string;
  /** `true` until the list of pairs has arrived. */
  loading: boolean;
  getPairById: (pair: string) => TradingPair | null;
  /** Called when Kraken has no such pair. The selection stays as it is. */
  onUnknownPair: () => void;
}

/**
 * Selects a pair in the trading store, which the order book, chart and ticker
 * read, as soon as the list of pairs has arrived.
 */
export function useSelectedPair({
  pair,
  loading,
  getPairById,
  onUnknownPair,
}: UseSelectedPairOptions) {
  const setSelectedPair = useTradingStore((state) => state.setSelectedPair);

  useEffect(() => {
    if (loading) return;

    const found = getPairById(pair);
    if (found) {
      setSelectedPair(found);
    } else {
      onUnknownPair();
    }
  }, [pair, loading, getPairById, onUnknownPair, setSelectedPair]);
}
