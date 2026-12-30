import { of } from 'rxjs';
import { watchTradingPairs } from '../trading-pairs-stream';

const { message } = vi.hoisted(() => ({
  message: (type: 'snapshot' | 'update', symbol: string, status: string) => ({
    type,
    data: { pairs: [{ symbol, status }] },
  }),
}));
vi.mock('ts-kraken', async () => ({
  ...(await import('../../../test/silent-kraken')),
  publicWsSubscription: () =>
    of(
      message('update', 'SOL/USD', 'online'),
      message('snapshot', 'BTC/USD', 'online'),
      message('update', 'ETH/USD', 'online'),
      message('update', 'BTC/USD', 'maintenance'),
    ),
}));

describe('watchTradingPairs', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('mergesUpdatesIntoSnapshot_ignoringEarlierOnes', async () => {
    const received: Record<string, string>[] = [];

    const subscription = watchTradingPairs().subscribe((pairs) =>
      received.push(
        Object.fromEntries(
          [...pairs.values()].map((pair) => [pair.symbol, pair.status]),
        ),
      ),
    );
    await vi.advanceTimersByTimeAsync(100);
    subscription.unsubscribe();

    expect(received).toEqual([
      { 'BTC/USD': 'online' },
      { 'BTC/USD': 'online', 'ETH/USD': 'online' },
      { 'BTC/USD': 'maintenance', 'ETH/USD': 'online' },
    ]);
  });
});
