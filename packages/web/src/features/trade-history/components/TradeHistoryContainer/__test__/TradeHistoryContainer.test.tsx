import type { MockInstance } from 'vitest';
import React from 'react';
import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { TradeHistoryTableProps } from '@repo/ui';
import {
  clearRequests,
  getCountRequest as countRequest,
  getRequest as request,
} from '../../../../../../test/fake-trade-server';
import { renderWithQueries as render } from '../../../../../../test/render-with-queries';
import type { TradeHistoryFilter } from '@repo/core';
import { MAX_TRADES } from '../../../use-trade-history';
import { TradeHistoryContainer } from '..';

vi.mock('ts-kraken', () => import('../../../../../../test/fake-kraken'));

// The test browser has no layout, so scrolling reports no rows. The real table
// is shown, and a test calls this function to report the rows on the screen
// itself.
let reportDrawnRows: TradeHistoryTableProps['onDrawnRowsChange'];
vi.mock('@repo/ui', async () => {
  const ui = await vi.importActual<typeof import('@repo/ui')>('@repo/ui');
  return {
    ...ui,
    TradeHistoryTable: (props: TradeHistoryTableProps) => {
      reportDrawnRows = props.onDrawnRowsChange;
      return <ui.TradeHistoryTable {...props} />;
    },
  };
});

const MARCH: TradeHistoryFilter = {
  market: 'BTC/USD',
  from: '2026-03-01',
  to: '2026-03-31',
};

const status = () => screen.getByRole('status').textContent;

/** Returns the figure shown with a label: `Loaded` → `20,000` */
const figure = (label: 'Loaded' | 'Total' | 'Latency') =>
  screen.getByText(label).nextElementSibling?.textContent;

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
    expect(figure('Loaded')).toBe('Loading…');

    await request(0).send({ rows: 3 });

    expect(status()).toBe('Loading…');
    expect(figure('Loaded')).toBe('3');
    expect(screen.getByRole('table')).toBeTruthy();
  });

  it('saysAllTradesArrived_whenPeriodHasNoMore', async () => {
    render(<TradeHistoryContainer filter={MARCH} />);
    await countRequest(0).answer(2);

    await request(0).send({ rows: 2 });
    await request(0).send({ end: true });

    expect(status()).toBe('All trades loaded');
    expect(figure('Loaded')).toBe('2');
  });

  it('saysPeriodIsEmpty_whenNoTradesArrive', async () => {
    render(<TradeHistoryContainer filter={MARCH} />);

    await request(0).send({ end: true });

    expect(screen.getByText('No trades in this period.')).toBeTruthy();
    expect(status()).toBe('');
    expect(figure('Loaded')).toBe('0');
    expect(figure('Latency')).toBe('–');
  });

  it('keepsArrivedTrades_whenStreamBreaks_andAddsTheRestOnRetry', async () => {
    render(<TradeHistoryContainer filter={MARCH} />);
    await request(0).send({ rows: 3 });
    await request(0).send({ breaks: true });
    expect(screen.getByRole('alert').textContent).toBe(
      'The connection broke before all trades arrived.',
    );
    expect(status()).toBe('');
    expect(figure('Loaded')).toBe('3');

    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await request(1).send({ rows: 5 });
    await request(1).send({ end: true });

    expect(screen.queryByRole('alert')).toBeNull();
    expect(status()).toBe('All trades loaded');
    expect(figure('Loaded')).toBe('8');
  });

  it('stopsOldRequestAndIgnoresItsTrades_whenMarketChanges', async () => {
    const { rerender } = render(<TradeHistoryContainer filter={MARCH} />);
    await request(0).send({ rows: 3 });

    rerender(
      <TradeHistoryContainer filter={{ ...MARCH, market: 'ETH/USD' }} />,
    );

    expect(request(0).signal.aborted).toBe(true);
    expect(figure('Loaded')).toBe('Loading…');
    await request(0).send({ rows: 3 });
    expect(figure('Loaded')).toBe('Loading…');
    await request(1).send({ rows: 1 });
    expect(figure('Loaded')).toBe('1');
  });

  it('showsTableAfterJump_onceLaterTradesFillTheScreen', async () => {
    // Updates less than 100 ms apart are skipped, so the clock moves a second
    // every time it is read.
    let now = 0;
    const clock = vi.spyOn(Date, 'now').mockImplementation(() => {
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
    expect(figure('Loaded')).toBe('150');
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
    await request(0).send({ breaks: true });
    const table = screen.getByRole('table');

    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect(figure('Loaded')).toBe('3');
    expect(screen.getByRole('table')).toBe(table);
  });
});

describe('TradeHistoryContainer total and time to the first trade', () => {
  const PIECE = 10_000;
  let now = 0;
  let clock: MockInstance;

  beforeEach(() => {
    now = 0;
    clock = vi.spyOn(performance, 'now').mockImplementation(() => now);
  });
  afterEach(() => {
    clock.mockRestore();
  });

  /**
   * Sends a full piece whose first trade arrives after this many milliseconds.
   */
  async function sendPiece(index: number, milliseconds: number) {
    now += milliseconds;
    await request(index).send({ rows: 1 });
    now += 5000;
    await request(index).send({ rows: PIECE - 1 });
    await request(index).send({ end: true });
  }

  it('showsTotalLoadedAndTimeToFirstTrade', async () => {
    render(<TradeHistoryContainer filter={MARCH} />);

    await sendPiece(0, 450);
    await countRequest(0).answer(1_965_071);

    expect(countRequest(0).query).toEqual({
      market: 'BTC/USD',
      from: '2026-03-01',
      to: '2026-04-01',
    });
    expect(figure('Loaded')).toBe(PIECE.toLocaleString());
    expect(figure('Total')).toBe((1_965_071).toLocaleString());
    expect(figure('Latency')).toBe(`${(0.45).toLocaleString()} s`);
  });

  it('showsTotalAsLoading_untilItArrives_andAsMissingWhenItFails', async () => {
    render(<TradeHistoryContainer filter={MARCH} />);
    await sendPiece(0, 450);
    expect(figure('Total')).toBe('Loading…');

    await countRequest(0).answer(new Error('Too many requests'));

    expect(figure('Total')).toBe('–');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByRole('table')).toBeTruthy();
  });

  it.each([
    ['market', { ...MARCH, market: 'ETH/USD' as const }],
    ['period', { ...MARCH, to: '2026-03-30' }],
  ])('replacesTotal_whenChanged: %s', async (_name, next) => {
    const { rerender } = render(<TradeHistoryContainer filter={MARCH} />);
    await countRequest(0).answer(30_000);

    rerender(<TradeHistoryContainer filter={next} />);
    await sendPiece(1, 450);

    expect(figure('Total')).toBe('Loading…');
    await countRequest(1).answer(20_000);
    expect(figure('Total')).toBe((20_000).toLocaleString());
  });

  it('keepsTotalAndTime_whileMoreTradesLoad', async () => {
    render(<TradeHistoryContainer filter={MARCH} />);
    await countRequest(0).answer(30_000);
    await sendPiece(0, 450);

    act(() => reportDrawnRows?.(PIECE, PIECE));
    await request(1).send({ rows: 1 });

    expect(status()).toBe('Loading…');
    expect(figure('Total')).toBe((30_000).toLocaleString());
    expect(figure('Latency')).toBe(`${(0.45).toLocaleString()} s`);
  });

  it('stopsOldTotalRequest_andIgnoresItsAnswer_afterAChange', async () => {
    const { rerender } = render(<TradeHistoryContainer filter={MARCH} />);
    rerender(
      <TradeHistoryContainer filter={{ ...MARCH, market: 'ETH/USD' }} />,
    );
    await sendPiece(1, 450);

    expect(countRequest(0).signal.aborted).toBe(true);
    await countRequest(0).answer(30_000);

    expect(figure('Total')).toBe('Loading…');
  });

  it('measuresAgainAndKeepsTotal_afterAJump', async () => {
    const { rerender } = render(<TradeHistoryContainer filter={MARCH} />);
    await countRequest(0).answer(30_000);
    await sendPiece(0, 450);

    rerender(
      <TradeHistoryContainer filter={{ ...MARCH, at: '2026-03-15T14:00' }} />,
    );
    // The jump requests later trades (1) and earlier trades (2) at once.
    await request(2).send({ end: true });
    await sendPiece(1, 21_300);

    expect(() => countRequest(1)).toThrow('was not made');
    expect(figure('Total')).toBe((30_000).toLocaleString());
    expect(figure('Latency')).toBe(
      `${(21.3).toLocaleString(undefined, { minimumFractionDigits: 2 })} s`,
    );
  });

  it('measuresFromTheRetry_whenFirstRequestBroughtNoTrades', async () => {
    render(<TradeHistoryContainer filter={MARCH} />);
    now = 9000;
    await request(0).send({ error: 'Broken' });
    expect(figure('Latency')).toBe('–');

    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await sendPiece(1, 450);

    expect(figure('Latency')).toBe(`${(0.45).toLocaleString()} s`);
  });

  it('requestsTotalAgainOnRetry_onlyWhenItFailedToo', async () => {
    render(<TradeHistoryContainer filter={MARCH} />);
    const retry = () =>
      userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await countRequest(0).answer(new Error('Broken'));
    await request(0).send({ error: 'Broken' });

    await retry();
    await countRequest(1).answer(30_000);
    await request(1).send({ error: 'Broken' });
    await retry();
    await sendPiece(2, 450);

    expect(() => countRequest(2)).toThrow('was not made');
    expect(figure('Total')).toBe((30_000).toLocaleString());
  });

  it('saysToJump_atTheMostTrades', async () => {
    render(<TradeHistoryContainer filter={MARCH} />);
    await countRequest(0).answer(1_965_071);

    for (let index = 0; index < MAX_TRADES / PIECE; index++) {
      const lastRow = index * PIECE;
      if (index > 0) act(() => reportDrawnRows?.(lastRow, lastRow));
      await sendPiece(index, 1);
    }

    expect(figure('Loaded')).toBe(MAX_TRADES.toLocaleString());
    expect(status()).toBe('To see others, jump to another time.');
  });
});
