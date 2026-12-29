import React from 'react';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { TradeRow, TradesQuery } from '../../../api/trade-history-api';
import type { TradeHistoryFilter } from '../../../domain/TradeHistoryFilter';
import { TradeHistoryContainer } from '..';

type Step = { rows: number } | { end: true } | { error: string };
type Request = {
  query: TradesQuery;
  signal: AbortSignal;
  send: (step: Step) => Promise<void>;
};
const mockRequests: Request[] = [];

// Trades come from the server; each request waits for what the test sends
jest.mock('../../../api/trade-history-api', () => ({
  streamTrades: async function* (query: TradesQuery, signal: AbortSignal) {
    const steps: Step[] = [];
    let wake: (() => void) | undefined;
    mockRequests.push({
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
      } else if ('error' in step) throw new Error(step.error);
      else if ('end' in step) return;
      else {
        yield Array.from(
          { length: step.rows },
          (_, i): TradeRow => ({
            time: '2026-03-01T00:00:00.000000Z',
            price: 1,
            volume: 1,
            side: 'buy',
            order_type: 'limit',
            trade_id: i,
          }),
        );
      }
    }
  },
}));

const MARCH: TradeHistoryFilter = {
  market: 'BTC/USD',
  from: '2026-03-01',
  to: '2026-03-31',
};

const status = () => screen.getByRole('status').textContent;

function request(index: number) {
  const found = mockRequests[index];
  if (!found) throw new Error(`Request ${index} was not made`);
  return found;
}

beforeEach(() => {
  mockRequests.length = 0;
});

describe('TradeHistoryContainer', () => {
  it('requestsPeriodUpToTheDayAfterItsLastDay', () => {
    render(<TradeHistoryContainer filter={MARCH} />);

    expect(request(0).query).toEqual({
      market: 'BTC/USD',
      from: '2026-03-01',
      to: '2026-04-01',
      limit: 10_000,
    });
  });

  it('showsArrivedTrades_whileTheRestIsLoading', async () => {
    render(<TradeHistoryContainer filter={MARCH} />);
    expect(screen.getByText('Loading trades…')).toBeTruthy();

    await request(0).send({ rows: 3 });

    expect(status()).toBe('Loading… 3 trades');
    expect(screen.getByRole('table')).toBeTruthy();
  });

  it.each([
    [2, 'All 2 trades'],
    [10_000, `First ${(10_000).toLocaleString()} trades`],
  ])('saysWhetherThereAreMore_when%dTradesArrived', async (rows, expected) => {
    render(<TradeHistoryContainer filter={MARCH} />);

    await request(0).send({ rows });
    await request(0).send({ end: true });

    expect(status()).toBe(expected);
  });

  it('saysPeriodIsEmpty_whenNoTradesArrive', async () => {
    render(<TradeHistoryContainer filter={MARCH} />);

    await request(0).send({ end: true });

    expect(screen.getByText('No trades in this period.')).toBeTruthy();
  });

  it('keepsArrivedTrades_whenStreamBreaks_andLoadsAgainOnRetry', async () => {
    render(<TradeHistoryContainer filter={MARCH} />);
    await request(0).send({ rows: 3 });
    await request(0).send({ error: 'Broken' });
    expect(screen.getByRole('alert').textContent).toBe('Broken');
    expect(status()).toBe('3 trades');

    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await request(1).send({ rows: 5 });
    await request(1).send({ end: true });

    expect(screen.queryByRole('alert')).toBeNull();
    expect(status()).toBe('All 5 trades');
  });

  it('stopsOldRequestAndIgnoresItsTrades_whenMarketChanges', async () => {
    const { rerender } = render(<TradeHistoryContainer filter={MARCH} />);
    await request(0).send({ rows: 3 });

    rerender(
      <TradeHistoryContainer filter={{ ...MARCH, market: 'ETH/USD' }} />,
    );

    expect(request(0).signal.aborted).toBe(true);
    expect(status()).toBe('Loading… 0 trades');
    await request(0).send({ rows: 3 });
    expect(status()).toBe('Loading… 0 trades');
    await request(1).send({ rows: 1 });
    expect(status()).toBe('Loading… 1 trade');
  });
});
