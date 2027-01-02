/** The app's selected market, and the hook components read it with. */

import { useStore } from 'zustand';
import { createTradingStore, type TradingState } from '@repo/core';
import { DEFAULT_PAIR, isPairLike } from '../app/pair-address';

const LAST_PAIR_KEY = 'rookie-trader-last-pair';

export const tradingStore = createTradingStore();

// Kept per tab, so a reload of History doesn't lose the pair of the Trade page,
// and two tabs with different pairs don't change each other.
tradingStore.subscribe(({ selectedPair }) => {
  if (!selectedPair) return;
  try {
    sessionStorage.setItem(LAST_PAIR_KEY, selectedPair.symbol);
  } catch {
    // The browser blocks storage: the pair is kept until the next reload.
  }
});

function readSavedPair(): string | null {
  try {
    return sessionStorage.getItem(LAST_PAIR_KEY);
  } catch {
    return null;
  }
}

/**
 * The pair opened last on the Trade page in this tab, such as `ETH/USD`, or
 * BTC/USD when there was none.
 */
export function getLastPair(): string {
  const pair =
    tradingStore.getState().selectedPair?.symbol ?? readSavedPair() ?? '';
  return isPairLike(pair) ? pair : DEFAULT_PAIR;
}

/**
 * The part of the state `selector` picks; the component re-renders when it
 * changes.
 */
export function useTradingStore<T>(selector: (state: TradingState) => T): T {
  return useStore(tradingStore, selector);
}
