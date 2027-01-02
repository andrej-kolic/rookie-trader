import { useCallback } from 'react';
import { getRouteApi } from '@tanstack/react-router';
import { DEFAULT_PAIR } from '../../app/pair-address';
import { FooterContainer } from '../../features/account/components/FooterContainer';
import { PriceChartContainer } from '../../features/candles/components/PriceChartContainer';
import { OrderBookDisplayContainer } from '../../features/order-book/components/OrderBookDisplayContainer';
import { tradePage } from './styles';
import { TradingHeader } from './TradingHeader';

const route = getRouteApi('/$pair');

/**
 * Shows the live market data of the pair in the address and the user's account.
 * A pair that doesn't exist is replaced with BTC/USD.
 */
export function TradePage() {
  const { pair } = route.useParams();
  const navigate = route.useNavigate();
  const s = tradePage();

  const handleSelect = useCallback(
    (symbol: string) =>
      void navigate({ to: '/$pair', params: { pair: symbol } }),
    [navigate],
  );

  // `replace`, so Back doesn't return to the pair that doesn't exist.
  const handleUnknownPair = useCallback(
    () =>
      void navigate({
        to: '/$pair',
        params: { pair: DEFAULT_PAIR },
        replace: true,
      }),
    [navigate],
  );

  return (
    <div className={s.root()} data-testid="trade-page">
      <header className={s.header()}>
        <TradingHeader
          pair={pair}
          onSelectPair={handleSelect}
          onUnknownPair={handleUnknownPair}
        />
      </header>

      <main className={s.main()}>
        <div className={s.panel({ className: 'col-[1]' })}>
          <OrderBookDisplayContainer />
        </div>
        <div className={s.panel({ className: 'col-[2]' })}>
          <PriceChartContainer />
        </div>
      </main>

      <FooterContainer />
    </div>
  );
}
