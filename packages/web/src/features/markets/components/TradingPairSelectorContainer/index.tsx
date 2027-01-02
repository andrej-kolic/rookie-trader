import { useMemo, useCallback, useState, useEffect } from 'react';
import { MarketSelector, type MarketItem } from '@repo/ui';
import { useTradingPairList } from '../../use-trading-pair-list';
import { useSelectedPair } from '../../use-selected-pair';
import { useTradingStore } from '../../../../stores/trading';

interface TradingPairSelectorContainerProps {
  /** The pair to select, such as `BTC/USD`. */
  pair: string;
  /** Called with the pair the user picks. */
  onSelect: (pair: string) => void;
  /** Called when Kraken has no such `pair`. */
  onUnknownPair: () => void;
}

export function TradingPairSelectorContainer({
  pair: requestedPair,
  onSelect,
  onUnknownPair,
}: TradingPairSelectorContainerProps) {
  const { pairs, loading, error, getPairById } = useTradingPairList();
  const selectedPairId = useTradingStore(
    (state) => state.selectedPair?.symbol ?? '',
  );

  // Favorites state (persisted to localStorage)
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('rookie-trader-favorites');
      const parsed: unknown = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed)
        ? parsed.filter((id) => typeof id === 'string')
        : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem('rookie-trader-favorites', JSON.stringify(favorites));
  }, [favorites]);

  const toggleFavorite = useCallback((id: string) => {
    setFavorites((prev) =>
      prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id],
    );
  }, []);

  useSelectedPair({
    pair: requestedPair,
    loading: pairs.length === 0,
    getPairById,
    onUnknownPair,
  });

  // Map domain models to UI component props
  const items: MarketItem[] = useMemo(
    () =>
      pairs.map((pair) => {
        // Calculate leverage (e.g. 0.2 margin = 5x)
        let leverage: string | undefined;
        if (pair.marginable && pair.marginInitial) {
          const lev = Math.round(1 / pair.marginInitial);
          if (lev > 1) {
            leverage = `${lev}x`;
          }
        }

        return {
          id: pair.symbol,
          symbol: pair.symbol,
          base: pair.base,
          quote: pair.quote,
          isMarginable: pair.marginable,
          leverage,
        };
      }),
    [pairs],
  );

  if (error) {
    return (
      <div
        className="flex grow items-center justify-center rounded-lg bg-surface text-danger"
        title={error.message}
      >
        Error loading markets
      </div>
    );
  }

  return (
    <MarketSelector
      items={items}
      selectedId={selectedPairId}
      onSelect={onSelect}
      favorites={favorites}
      onToggleFavorite={toggleFavorite}
      placeholder={loading ? 'Loading markets…' : 'Select pair'}
    />
  );
}
