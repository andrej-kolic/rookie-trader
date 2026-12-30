import { of } from 'rxjs';
import { watchTicker } from '../ticker-stream';

// One socket carries the messages of every subscribed market, as in ts-kraken
vi.mock('ts-kraken', async () => ({
  ...(await import('../../../test/silent-kraken')),
  publicWsSubscription: () =>
    of(
      { data: [{ symbol: 'ETH/USD', last: 3000 }] },
      { data: [{ symbol: 'BTC/USD', last: 60000 }] },
    ),
}));

describe('watchTicker', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('ignoresOtherMarkets_onTheSameSocket', async () => {
    const received: string[] = [];

    const subscription = watchTicker('BTC/USD').subscribe((ticker) =>
      received.push(ticker.symbol),
    );
    await vi.advanceTimersByTimeAsync(100);
    subscription.unsubscribe();

    expect(received).toEqual(['BTC/USD']);
  });
});
