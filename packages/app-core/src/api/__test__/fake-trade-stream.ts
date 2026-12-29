import { act } from '@testing-library/react';
import type { TradeRow, TradesQuery } from '../trade-history-api';

type Step = { rows: number } | { end: true } | { error: string };

type FakeRequest = {
  query: TradesQuery;
  signal: AbortSignal;
  /** Sends the next trades, ends the response or breaks it. */
  send: (step: Step) => Promise<void>;
};

const requests: FakeRequest[] = [];

/** Returns the request with this number, starting from 0. */
export function getRequest(index: number): FakeRequest {
  const request = requests[index];
  if (!request) throw new Error(`Request ${index} was not made`);
  return request;
}

export const countRequests = () => requests.length;

export function clearRequests() {
  requests.length = 0;
}

/**
 * Replaces the real `streamTrades` in tests. Each request waits for what the test
 * sends. Trade ids continue from the requested trade: 1, 2, 3… after it, or
 * -1, -2, -3… before it.
 */
export async function* streamTrades(
  query: TradesQuery,
  signal: AbortSignal,
): AsyncGenerator<TradeRow[]> {
  const steps: Step[] = [];
  let wake: (() => void) | undefined;
  let id = (query.after ?? query.before)?.id ?? 0;
  const nextId = () => (query.before ? --id : ++id);

  requests.push({
    query,
    signal,
    send: (step) =>
      act(async () => {
        steps.push(step);
        wake?.();
        await new Promise((resolve) => setTimeout(resolve));
      }),
  });

  for (;;) {
    const step = steps.shift();
    if (!step) {
      await new Promise<void>((resolve) => {
        wake = resolve;
      });
    } else if ('error' in step) {
      throw new Error(step.error);
    } else if ('end' in step) {
      return;
    } else {
      yield Array.from(
        { length: step.rows },
        (): TradeRow => ({
          time: '2026-03-01T00:00:00.000000Z',
          price: 1,
          volume: 1,
          side: 'buy',
          order_type: 'limit',
          trade_id: nextId(),
        }),
      );
    }
  }
}
