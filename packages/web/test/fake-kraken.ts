import { NEVER, Subject } from 'rxjs';
import { act, waitFor } from '@testing-library/react';

/**
 * Stands in for `ts-kraken`, so tests open no socket and make no request:
 * `vi.mock('ts-kraken', () => import('<path to>/test/fake-kraken'));`
 *
 * Every stream stays silent until the test calls `publish`, and a REST request
 * gets no answer unless the test mocks `publicRestRequest`.
 */

const streams = new Map<string, Subject<unknown>>();

/**
 * The stream with this name: the channel, and the symbols if it has any, such
 * as `balances` or `ticker BTC/USD`.
 */
function getStream(name: string): Subject<unknown> {
  const stream = streams.get(name) ?? new Subject<unknown>();
  streams.set(name, stream);
  return stream;
}

/**
 * Waits for the app to subscribe to a stream. It takes 100 ms, because the app
 * delays every subscription (`SUBSCRIPTION_DEBOUNCE_MS` in `@repo/core`).
 */
async function waitForSubscriber(name: string): Promise<Subject<unknown>> {
  const stream = getStream(name);
  await waitFor(() => {
    expect(stream.observed).toBe(true);
  });
  return stream;
}

/** Sends a Kraken message to the app, once it has subscribed. */
export async function publish(name: string, message: unknown): Promise<void> {
  const stream = await waitForSubscriber(name);
  act(() => {
    stream.next(message);
  });
}

/** Breaks a stream's connection, once the app has subscribed. */
export async function breakStream(name: string, error: Error): Promise<void> {
  const stream = await waitForSubscriber(name);
  act(() => {
    stream.error(error);
  });
}

interface Subscription {
  channel: string;
  params?: { symbol?: string[] };
}

export const publicWsSubscription = ({ channel, params }: Subscription) =>
  getStream([channel, ...(params?.symbol ?? [])].join(' '));
export const privateWsSubscription = ({ channel }: Subscription) =>
  Promise.resolve(getStream(channel));
export const publicWsStatus$ = getStream('status');
export const publicWsConnected$ = NEVER;
export const publicWsDisconnected$ = NEVER;
export const publicWsHeartbeat$ = NEVER;

export const publicRestRequest = vi.fn<(request: unknown) => Promise<unknown>>(
  () => new Promise(() => undefined),
);
