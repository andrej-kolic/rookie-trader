import { createStore } from 'zustand/vanilla';
import type { TradingPair } from './trading-pair';

export interface TradingState {
  selectedPair: TradingPair | null;
  setSelectedPair: (pair: TradingPair | null) => void;
}

/** A store for the market the user has picked; none at first. */
export function createTradingStore() {
  return createStore<TradingState>()((set, get) => ({
    selectedPair: null,
    setSelectedPair: (pair) => {
      // Only update if the symbol actually changed to prevent unnecessary
      // rerenders
      const currentPair = get().selectedPair;
      if (currentPair?.symbol !== pair?.symbol) {
        set({ selectedPair: pair });
      }
    },
  }));
}
