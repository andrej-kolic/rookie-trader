import { TradingPairSelectorContainer } from '../../../features/markets/components/TradingPairSelectorContainer';
import { TickerDisplayContainer } from '../../../features/ticker/components/TickerDisplayContainer';
import { tradingHeader } from './styles';

interface TradingHeaderProps {
  pair: string;
  onSelectPair: (pair: string) => void;
  onUnknownPair: () => void;
}

/**
 * Trading Header Component
 * Combines trading pair selector (left) and ticker display (right)
 * Side by side, stacked on phones
 */
export function TradingHeader({
  pair,
  onSelectPair,
  onUnknownPair,
}: TradingHeaderProps) {
  const s = tradingHeader();
  return (
    <div className={s.root()}>
      <div className={s.selector()}>
        <TradingPairSelectorContainer
          pair={pair}
          onSelect={onSelectPair}
          onUnknownPair={onUnknownPair}
        />
      </div>
      <div className={s.ticker()}>
        <TickerDisplayContainer />
      </div>
    </div>
  );
}
