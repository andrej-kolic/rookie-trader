import React from 'react';
import { render, screen } from '@testing-library/react';
import { renderWithQueries } from '../../../../test/render-with-queries';
import { OrderBookDisplayContainer } from '../../../features/order-book/components/OrderBookDisplayContainer';
import { TickerDisplayContainer } from '../../../features/ticker/components/TickerDisplayContainer';
import { PriceChartContainer } from '../../../features/candles/components/PriceChartContainer';
import { tradingStore } from '../../../stores/trading';

// Market data comes from Kraken over WebSocket and HTTP
vi.mock('ts-kraken', () => import('../../../../test/fake-kraken'));

describe('market data while markets are loading', () => {
  beforeEach(() => {
    tradingStore.setState({ selectedPair: null });
  });

  it('showsOrderBookPlaceholder_whenNoPairYet', () => {
    render(<OrderBookDisplayContainer />);

    expect(
      screen.getByRole('status', { name: 'Loading order book' }),
    ).toBeTruthy();
  });

  it('showsTickerPlaceholder_whenNoPairYet', () => {
    render(<TickerDisplayContainer />);

    expect(screen.getByRole('status', { name: 'Loading ticker' })).toBeTruthy();
  });

  it('showsChartLoading_whenNoPairYet', () => {
    renderWithQueries(<PriceChartContainer />);

    expect(screen.getByText('Loading...')).toBeTruthy();
    expect(screen.queryByText(/Select a trading pair/)).toBeNull();
  });
});
