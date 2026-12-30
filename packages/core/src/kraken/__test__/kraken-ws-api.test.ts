import { concat, NEVER, of } from 'rxjs';
import * as Kraken from 'ts-kraken';
import { configureLogging, type LogRecord } from '@repo/commons';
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
const fetchMock = vi.spyOn(globalThis, 'fetch');
const wsTokenReply = (token: string) => Response.json({ result: { token } });

const subscribe = vi.mocked(Kraken.privateWsSubscription);
let logged: LogRecord[] = [];

const openExecutions = () =>
  subscribeToExecutions('https://api.test', () => 'auth-token');

beforeEach(() => {
  logged = [];
  configureLogging({ appenders: [(record) => logged.push(record)] });
  fetchMock
    .mockResolvedValueOnce(wsTokenReply('ws-token-1'))
    .mockResolvedValueOnce(wsTokenReply('ws-token-2'));
  vi.useFakeTimers();
  resetWsToken();
});

afterEach(() => {
  vi.useRealTimers();
  configureLogging({});
});

describe('subscribeToExecutions', () => {
  it('resubscribes_whenSocketClosesCleanly', async () => {
    subscribe
      // First connection: one message, then a clean close (stream completes)
      .mockResolvedValueOnce(of('first') as never)
      .mockResolvedValueOnce(concat(of('second'), NEVER) as never);
    const received: unknown[] = [];

    const subscription = openExecutions().subscribe((message) =>
      received.push(message),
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

    const subscription = openExecutions().subscribe();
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

    const subscription = openExecutions().subscribe();
    await vi.advanceTimersByTimeAsync(5000);
    subscription.unsubscribe();

    expect(subscribe.mock.calls.map(([, token]) => token)).toEqual([
      'ws-token-1',
      'ws-token-2',
    ]);
  });

  it('logsWarningPerFailedConnection_whileItKeepsRetrying', async () => {
    const rejection = 'Method subscribe returned error: EGeneral:Unavailable';
    subscribe
      .mockRejectedValueOnce(rejection)
      .mockRejectedValueOnce(rejection)
      .mockResolvedValueOnce(NEVER);
    fetchMock.mockResolvedValueOnce(wsTokenReply('ws-token-3'));

    const subscription = openExecutions().subscribe();
    await vi.advanceTimersByTimeAsync(8000);
    subscription.unsubscribe();

    const warning = {
      level: 'warn',
      name: 'core:kraken:kraken-ws-api',
      args: ['executions failed, reconnecting:', rejection],
    };
    expect(logged).toEqual([warning, warning]);
  });

  it('logsStreamActivity_atDebugLevel', async () => {
    configureLogging({
      level: 'debug',
      appenders: [(record) => logged.push(record)],
    });
    subscribe
      // First connection closes cleanly, the second stays open
      .mockResolvedValueOnce(of('first') as never)
      .mockResolvedValueOnce(NEVER);

    const subscription = openExecutions().subscribe();
    await vi.advanceTimersByTimeAsync(5000);
    subscription.unsubscribe();

    expect(logged.map(({ level, args }) => [level, ...args])).toEqual([
      ['debug', 'executions subscribing'],
      ['debug', 'executions closed, reconnecting'],
      ['debug', 'executions subscribing'],
      ['debug', 'executions unsubscribed'],
    ]);
  });
});
