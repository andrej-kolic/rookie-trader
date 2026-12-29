import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  clearRequests,
  getRequest as request,
} from '../../../api/__test__/fake-trade-stream';
import type { TradeHistoryFilter } from '../../../domain/TradeHistoryFilter';
import { TradeHistoryContainer } from '..';

// Trades come from the server; each request waits for what the test sends
jest.mock('../../../api/trade-history-api', () =>
  jest.requireActual<object>('../../../api/__test__/fake-trade-stream'),
);

const MARCH: TradeHistoryFilter = {
  market: 'BTC/USD',
  from: '2026-03-01',
  to: '2026-03-31',
};

const status = () => screen.getByRole('status').textContent;

beforeEach(() => {
  clearRequests();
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
    [10_000, `First ${(10_000).toLocaleString()} trades, scroll for more`],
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

  it('keepsArrivedTrades_whenStreamBreaks_andAddsTheRestOnRetry', async () => {
    render(<TradeHistoryContainer filter={MARCH} />);
    await request(0).send({ rows: 3 });
    await request(0).send({ error: 'Broken' });
    expect(screen.getByRole('alert').textContent).toBe('Broken');
    expect(status()).toBe('3 trades');

    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await request(1).send({ rows: 5 });
    await request(1).send({ end: true });

    expect(screen.queryByRole('alert')).toBeNull();
    expect(status()).toBe('All 8 trades');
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

  it('showsTableAfterJump_onceLaterTradesFillTheScreen', async () => {
    // Updates less than 100 ms apart are skipped, so the clock moves a second
    // every time it is read.
    let now = 0;
    const clock = jest.spyOn(Date, 'now').mockImplementation(() => {
      now += 1000;
      return now;
    });
    render(
      <TradeHistoryContainer filter={{ ...MARCH, at: '2026-03-15T14:00' }} />,
    );

    await request(1).send({ rows: 50 });
    await request(0).send({ rows: 5 });
    expect(screen.queryByRole('table')).toBeNull();
    await request(0).send({ rows: 95 });

    expect(screen.getByRole('table')).toBeTruthy();
    expect(status()).toBe('Loading… 150 trades');
    clock.mockRestore();
  });

  it('showsTableAfterJump_whenPeriodHasFewLaterTrades', async () => {
    render(
      <TradeHistoryContainer filter={{ ...MARCH, at: '2026-03-15T14:00' }} />,
    );

    await request(0).send({ rows: 5 });
    await request(0).send({ end: true });

    expect(screen.getByRole('table')).toBeTruthy();
  });

  it('showsOnlyTheError_whenBothRequestsOfAJumpFail', async () => {
    render(
      <TradeHistoryContainer filter={{ ...MARCH, at: '2026-03-15T14:00' }} />,
    );

    await request(0).send({ error: 'Broken' });
    await request(1).send({ error: 'Broken' });

    expect(screen.getByRole('alert').textContent).toBe('Broken');
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('keepsTable_whenRetryingWithFewLaterTrades', async () => {
    render(
      <TradeHistoryContainer filter={{ ...MARCH, at: '2026-03-15T14:00' }} />,
    );
    await request(0).send({ rows: 3 });
    await request(0).send({ error: 'Broken' });
    const table = screen.getByRole('table');

    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect(status()).toBe('Loading… 3 trades');
    expect(screen.getByRole('table')).toBe(table);
  });
});
