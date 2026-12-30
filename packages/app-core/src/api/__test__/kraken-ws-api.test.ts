import { concat, NEVER, of } from 'rxjs';
import * as Kraken from 'ts-kraken';
import { resetWsToken, subscribeToExecutions } from '../kraken-ws-api';

// The Kraken WebSocket and the HTTP token endpoint are the network boundary
vi.mock('ts-kraken', () => ({
  privateWsSubscription: vi.fn<typeof Kraken.privateWsSubscription>(),
  publicWsSubscription: () => NEVER,
  publicWsStatus$: NEVER,
  publicWsConnected$: NEVER,
  publicWsDisconnected$: NEVER,
  publicWsHeartbeat$: NEVER,
}));
const mockGetWsToken = vi.fn<() => Promise<string>>();
vi.mock('../auth-api', () => ({
  getWsToken: () => mockGetWsToken(),
}));

const subscribe = vi.mocked(Kraken.privateWsSubscription);

beforeEach(() => {
  mockGetWsToken
    .mockResolvedValueOnce('ws-token-1')
    .mockResolvedValueOnce('ws-token-2');
  vi.useFakeTimers();
  resetWsToken();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('subscribeToExecutions', () => {
  it('resubscribes_whenSocketClosesCleanly', async () => {
    subscribe
      // First connection: one message, then a clean close (stream completes)
      .mockResolvedValueOnce(of('first') as never)
      .mockResolvedValueOnce(concat(of('second'), NEVER) as never);
    const received: unknown[] = [];

    const subscription = subscribeToExecutions(() => 'auth-token').subscribe(
      (message) => received.push(message),
    );
    await vi.advanceTimersByTimeAsync(5000);
    subscription.unsubscribe();

    expect(received).toEqual(['first', 'second']);
    expect(subscribe).toHaveBeenCalledTimes(2);
  });

  it('usesFreshToken_whenReconnecting', async () => {
    subscribe
      .mockResolvedValueOnce(of('first') as never)
      .mockResolvedValueOnce(NEVER);

    const subscription = subscribeToExecutions(() => 'auth-token').subscribe();
    await vi.advanceTimersByTimeAsync(5000);
    subscription.unsubscribe();

    expect(subscribe.mock.calls.map(([, token]) => token)).toEqual([
      'ws-token-1',
      'ws-token-2',
    ]);
  });

  it('usesFreshToken_whenKrakenRejectsSubscription', async () => {
    subscribe
      .mockRejectedValueOnce(
        'Method subscribe returned error: EAccount:Invalid token',
      )
      .mockResolvedValueOnce(NEVER);

    const subscription = subscribeToExecutions(() => 'auth-token').subscribe();
    await vi.advanceTimersByTimeAsync(5000);
    subscription.unsubscribe();

    expect(subscribe.mock.calls.map(([, token]) => token)).toEqual([
      'ws-token-1',
      'ws-token-2',
    ]);
  });
});
