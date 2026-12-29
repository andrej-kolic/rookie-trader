import React from 'react';
import { TradingHeader } from '../components/TradingHeader';
import { OrderBookDisplayContainer } from '../containers/OrderBookDisplayContainer';
import { PriceChartContainer } from '../containers/PriceChartContainer';
import { FooterContainer } from '../containers/FooterContainer';
import { appLayout } from '../app.styles';

/** Shows the live market data of the selected pair and the user's account. */
export function TradePage(): React.JSX.Element {
  const s = appLayout();
  return (
    <>
      <header className={s.tradingHeader()}>
        <TradingHeader />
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
    </>
  );
}
