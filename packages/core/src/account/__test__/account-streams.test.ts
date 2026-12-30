import { concat, merge, NEVER, type Observable, of } from 'rxjs';
import * as Kraken from 'ts-kraken';
import { resetWsToken } from '../../auth/ws-token';
import {
  type Executions,
  watchBalances,
  watchExecutions,
} from '../account-streams';

// The Kraken WebSocket and the HTTP token endpoint are the network boundary
vi.mock('ts-kraken', async () => ({
  ...(await import('../../../test/silent-kraken')),
  privateWsSubscription: vi.fn<typeof Kraken.privateWsSubscription>(),
}));
const fetchMock = vi.spyOn(globalThis, 'fetch');
const connect = vi.mocked(Kraken.privateWsSubscription);

const AUTH = { baseUrl: 'https://api.test', getAuthToken: () => 'auth-token' };

/** Makes the next connection send these messages and then stay open. */
const sendOnConnect = (...messages: unknown[]) =>
  connect.mockResolvedValueOnce(concat(of(...messages), NEVER) as never);
/** Makes the next connection send these messages and then close. */
const sendAndClose = (...messages: unknown[]) =>
  connect.mockResolvedValueOnce(of(...messages) as never);

const order = (id: string, minute: number) => ({
  exec_type: 'new',
  order_id: id,
  symbol: 'BTC/USD',
  side: 'buy',
  order_type: 'limit',
  limit_price: 60000,
  order_qty: 1,
  order_status: 'new',
  timestamp: `2026-12-30T10:0${minute}:00Z`,
});

const usedTokens = () => connect.mock.calls.map(([, token]) => token);

beforeEach(() => {
  let issued = 0;
  fetchMock.mockImplementation(() => {
    issued += 1;
    return Promise.resolve(
      Response.json({ result: { token: `ws-token-${issued}` } }),
    );
  });
  vi.useFakeTimers();
  resetWsToken();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('watchBalances', () => {
  const watch = async () => {
    const received: Record<string, number>[] = [];
    const subscription = watchBalances(AUTH).subscribe((balances) =>
      received.push(
        Object.fromEntries(balances.map((b) => [b.asset, b.balance])),
      ),
    );
    await vi.advanceTimersByTimeAsync(5000);
    subscription.unsubscribe();
    return received;
  };

  it('emitsAllBalances_whenOneChanges', async () => {
    sendOnConnect(
      {
        data: [
          { asset: 'BTC', balance: 1 },
          { asset: 'USD', balance: 500 },
        ],
      },
      { data: [{ asset: 'USD', balance: 200 }] },
    );

    expect(await watch()).toEqual([
      { BTC: 1, USD: 500 },
      { BTC: 1, USD: 200 },
    ]);
  });

  it('dropsBalanceMissingFromNewSnapshot_afterReconnect', async () => {
    sendAndClose({
      data: [
        { asset: 'BTC', balance: 1 },
        { asset: 'USD', balance: 500 },
      ],
    });
    sendOnConnect({ data: [{ asset: 'USD', balance: 900 }] });

    expect(await watch()).toEqual([{ BTC: 1, USD: 500 }, { USD: 900 }]);
  });
});

describe('watchExecutions', () => {
  const watch = async () => {
    const received: Executions[] = [];
    const subscription = watchExecutions(AUTH).subscribe((executions) =>
      received.push(executions),
    );
    await vi.advanceTimersByTimeAsync(5000);
    subscription.unsubscribe();
    return received;
  };

  it('emitsOpenOrdersNewestFirst', async () => {
    sendOnConnect({
      type: 'snapshot',
      data: [order('older', 1), order('newer', 2)],
    });

    const [executions] = await watch();

    expect(executions?.openOrders.map(({ id }) => id)).toEqual([
      'newer',
      'older',
    ]);
  });

  it('usesFreshToken_whenReconnecting', async () => {
    sendAndClose({ type: 'snapshot', data: [] });
    sendOnConnect({ type: 'snapshot', data: [] });

    await watch();

    expect(usedTokens()).toEqual(['ws-token-1', 'ws-token-2']);
  });

  it('usesFreshToken_whenKrakenRejectsSubscription', async () => {
    connect.mockRejectedValueOnce(
      'Method subscribe returned error: EAccount:Invalid token',
    );
    sendOnConnect({ type: 'snapshot', data: [] });

    await watch();

    expect(usedTokens()).toEqual(['ws-token-1', 'ws-token-2']);
  });
});

describe('WebSocket token', () => {
  const OTHER_AUTH = { ...AUTH, getAuthToken: () => 'other-auth-token' };

  /** Opens the streams at once and closes them after they have connected. */
  const watchTogether = async (...streams: Observable<unknown>[]) => {
    streams.forEach(() => sendOnConnect());
    const subscription = merge(...streams).subscribe();
    await vi.advanceTimersByTimeAsync(1000);
    subscription.unsubscribe();
  };

  it('isRequestedOnce_whenOneAccountsStreamsConnectTogether', async () => {
    // The answer takes 50 ms, so the second stream asks while the first waits.
    fetchMock.mockImplementation(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50));
      return Response.json({
        result: { token: `ws-token-${fetchMock.mock.calls.length}` },
      });
    });

    await watchTogether(watchBalances(AUTH), watchExecutions(AUTH));

    expect(usedTokens()).toEqual(['ws-token-1', 'ws-token-1']);
  });

  it('isTheAccountsOwn_whenTwoAccountsConnectTogether', async () => {
    fetchMock.mockImplementation((_url, init) => {
      const signIn = new Headers(init?.headers).get('Authorization');
      return Promise.resolve(
        Response.json({ result: { token: `ws-token for ${signIn}` } }),
      );
    });

    await watchTogether(watchBalances(AUTH), watchBalances(OTHER_AUTH));

    expect(usedTokens()).toEqual([
      'ws-token for Bearer auth-token',
      'ws-token for Bearer other-auth-token',
    ]);
  });
});
