import { concat, defer, NEVER, type Observable, of, throwError } from 'rxjs';
import { configureLogging, type LogRecord } from '@repo/commons';
import { withReconnect } from '../kraken-ws-api';

vi.mock('ts-kraken', () => import('../../../test/silent-kraken'));

const RECONNECT_MS = 3000;

let logged: LogRecord[] = [];

/** A stream whose first subscription gets the first connection, and so on. */
const connectInTurn = (...connections: Observable<string>[]) =>
  withReconnect(
    'ticker BTC/USD',
    defer(() => connections.shift() ?? NEVER),
  );

/** Subscribes, lets three reconnects pass and returns what arrived. */
async function receive(stream$: Observable<string>): Promise<string[]> {
  const received: string[] = [];
  const subscription = stream$.subscribe((message) => received.push(message));
  await vi.advanceTimersByTimeAsync(3 * RECONNECT_MS + 500);
  subscription.unsubscribe();
  return received;
}

beforeEach(() => {
  logged = [];
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  configureLogging({ level: 'silent' });
});

describe('withReconnect', () => {
  it('resubscribes_whenSocketClosesCleanly', async () => {
    const received = await receive(
      connectInTurn(of('first'), concat(of('second'), NEVER)),
    );

    expect(received).toEqual(['first', 'second']);
  });

  it('logsWarningPerFailedConnection_whileItKeepsRetrying', async () => {
    configureLogging({ appenders: [(record) => logged.push(record)] });
    const failure = new Error('socket failed');
    const fail = throwError(() => failure);

    const received = await receive(
      connectInTurn(fail, fail, concat(of('third'), NEVER)),
    );

    const warning = {
      level: 'warn',
      name: 'core:kraken:kraken-ws-api',
      args: ['ticker BTC/USD failed, reconnecting:', failure],
    };
    expect(received).toEqual(['third']);
    expect(logged).toEqual([warning, warning]);
  });

  it('logsStreamActivity_atDebugLevel', async () => {
    configureLogging({
      level: 'debug',
      appenders: [(record) => logged.push(record)],
    });

    await receive(connectInTurn(of('first'), NEVER));

    expect(logged.map(({ level, args }) => [level, ...args])).toEqual([
      ['debug', 'ticker BTC/USD subscribing'],
      ['debug', 'ticker BTC/USD closed, reconnecting'],
      ['debug', 'ticker BTC/USD subscribing'],
      ['debug', 'ticker BTC/USD unsubscribed'],
    ]);
  });
});
