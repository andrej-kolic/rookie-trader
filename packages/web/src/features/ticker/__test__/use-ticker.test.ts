import { renderHook } from '@testing-library/react';
import { useTicker } from '../use-ticker';
import { publish } from '../../../../test/fake-kraken';

// Ticker updates arrive over the public Kraken WebSocket, one stream per symbol
vi.mock('ts-kraken', () => import('../../../../test/fake-kraken'));

const publishPrice = (symbol: string, last: number) =>
  publish(`ticker ${symbol}`, {
    data: [
      {
        symbol,
        last,
        bid: last,
        bid_qty: 1,
        ask: last,
        ask_qty: 1,
        high: last,
        low: last,
        volume: 1,
        vwap: last,
        change: 0,
        change_pct: 0,
      },
    ],
  });

describe('useTicker', () => {
  it('returnsNoTicker_afterSymbolChangeUntilNewPairUpdates', async () => {
    const { result, rerender } = renderHook(({ symbol }) => useTicker(symbol), {
      initialProps: { symbol: 'BTC/USD' },
    });
    await publishPrice('BTC/USD', 60000);

    rerender({ symbol: 'ETH/USD' });

    expect(result.current.ticker).toBeNull();
    expect(result.current.loading).toBe(true);

    await publishPrice('ETH/USD', 3000);

    expect(result.current.ticker?.symbol).toBe('ETH/USD');
  });
});
