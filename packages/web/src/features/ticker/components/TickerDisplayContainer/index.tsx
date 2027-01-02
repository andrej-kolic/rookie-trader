import { useMemo } from 'react';
import {
  formatChangePct,
  formatPrice,
  formatShortQuantity,
  isPriceRising,
} from '@repo/core';
import { TickerDisplay, type TickerDisplayProps } from '@repo/ui';
import { useTicker } from '../../use-ticker';
import { useTradingStore } from '../../../../stores/trading';

/**
 * Container component for ticker display
 * Connects business layer (useTicker hook) to presentation layer
 * (TickerDisplay). Maps domain model to UI props
 */
export function TickerDisplayContainer() {
  const selectedPair = useTradingStore((state) => state.selectedPair);
  const { ticker, loading, error } = useTicker(selectedPair?.symbol ?? null);

  const displayProps: TickerDisplayProps = useMemo(() => {
    // No pair yet: markets are still loading (a pair is always set once they
    // have)
    if (!selectedPair) {
      return {
        symbol: '',
        loading: true,
      };
    }

    // Error state
    if (error) {
      return {
        symbol: selectedPair.symbol,
        error: error.message,
      };
    }

    // Loading state (keep last ticker visible if available)
    if (loading && !ticker) {
      return {
        symbol: selectedPair.symbol,
        loading: true,
      };
    }

    // No ticker data yet
    if (!ticker) {
      return {
        symbol: selectedPair.symbol,
        loading: true,
      };
    }

    return {
      symbol: ticker.symbol,
      lastPrice: formatPrice(selectedPair, ticker.last),
      bid: formatPrice(selectedPair, ticker.bid),
      bidQty: formatShortQuantity(selectedPair, ticker.bidQty),
      ask: formatPrice(selectedPair, ticker.ask),
      askQty: formatShortQuantity(selectedPair, ticker.askQty),
      high24h: formatPrice(selectedPair, ticker.high24h),
      low24h: formatPrice(selectedPair, ticker.low24h),
      volume24h: formatShortQuantity(selectedPair, ticker.volume24h),
      changePct: formatChangePct(ticker),
      isPriceRising: isPriceRising(ticker),
      loading: loading,
    };
  }, [ticker, selectedPair, loading, error]);

  return <TickerDisplay {...displayProps} />;
}
