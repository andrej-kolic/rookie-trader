/** The app's selected market, and the hook components read it with. */

import { useStore } from 'zustand';
import { createTradingStore, type TradingState } from '@repo/core';

export const tradingStore = createTradingStore();

/**
 * The part of the state `selector` picks; the component re-renders when it
 * changes.
 */
export function useTradingStore<T>(selector: (state: TradingState) => T): T {
  return useStore(tradingStore, selector);
}
