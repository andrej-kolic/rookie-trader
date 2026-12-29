import { act, renderHook } from '@testing-library/react';
import {
  clearRequests,
  countRequests,
  getRequest,
} from '../../api/__test__/fake-trade-stream';
import type { TradeHistoryFilter } from '../../domain/TradeHistoryFilter';
import { MAX_TRADES, useTradeHistory } from '../use-trade-history';

// Trades come from the server; each request waits for what the test sends
jest.mock('../../api/trade-history-api', () =>
  jest.requireActual<object>('../../api/__test__/fake-trade-stream'),
);

const MARCH: TradeHistoryFilter = {
  market: 'BTC/USD',
  from: '2026-03-01',
  to: '2026-03-31',
};
const PIECE = 10_000;

function renderHistory() {
  const { result, rerender } = renderHook(useTradeHistory, {
    initialProps: MARCH,
  });
  return {
    current: () => result.current,
    rerender,
    loadMore: () => {
      act(() => {
        result.current.loadMore();
      });
    },
    retry: () => {
      act(() => {
        result.current.retry();
      });
    },
  };
}

/** Answers a request with this many trades and ends it. */
async function answer(index: number, rows: number) {
  await getRequest(index).send({ rows });
  await getRequest(index).send({ end: true });
}

beforeEach(clearRequests);

describe('useTradeHistory', () => {
  it('addsNextPieceAfterTheLastTrade', async () => {
    const history = renderHistory();
    await answer(0, PIECE);

    history.loadMore();
    expect(getRequest(1).query.after).toMatchObject({ id: PIECE });
    await answer(1, 5);

    const { trades, tradeCount, complete } = history.current();
    expect(tradeCount).toBe(PIECE + 5);
    expect(trades.map((trade) => trade.id)).toEqual(
      Array.from({ length: PIECE + 5 }, (_, i) => i + 1),
    );
    expect(complete).toBe(true);
  });

  it('makesOneRequestAtATime_whenAskedAgainWhileLoading', async () => {
    const history = renderHistory();
    history.loadMore();
    await answer(0, PIECE);

    history.loadMore();
    history.loadMore();

    expect(countRequests()).toBe(2);
  });

  it('stopsAtTheEndOfThePeriod', async () => {
    const history = renderHistory();
    await answer(0, 5);

    history.loadMore();

    expect(countRequests()).toBe(1);
  });

  it('isCompleteWithoutNewTrades_whenPeriodEndsExactlyAtAPiece', async () => {
    const history = renderHistory();
    await answer(0, PIECE);
    history.loadMore();

    await getRequest(1).send({ end: true });

    expect(history.current()).toMatchObject({
      tradeCount: PIECE,
      complete: true,
    });
  });

  it('waitsForRetryAfterAnError_andContinuesAfterTheLastArrivedTrade', async () => {
    const history = renderHistory();
    await getRequest(0).send({ rows: 3 });
    await getRequest(0).send({ error: 'Broken' });

    history.loadMore();
    expect(countRequests()).toBe(1);
    history.retry();

    expect(getRequest(1).query.after).toMatchObject({ id: 3 });
    expect(history.current()).toMatchObject({
      tradeCount: 3,
      loading: true,
      error: null,
    });
  });

  it('stopsAtTheMostTradesABrowserCanScroll', async () => {
    const history = renderHistory();
    for (let index = 0; index < MAX_TRADES / PIECE; index++) {
      history.loadMore();
      await answer(index, PIECE);
    }

    history.loadMore();

    expect(countRequests()).toBe(MAX_TRADES / PIECE);
    expect(history.current()).toMatchObject({
      tradeCount: MAX_TRADES,
      loading: false,
      complete: false,
    });
  });

  it('startsFromTheFirstTrade_whenPeriodChangesAfterScrolling', async () => {
    const history = renderHistory();
    await answer(0, PIECE);
    history.loadMore();

    history.rerender({ ...MARCH, from: '2026-03-02' });

    expect(getRequest(1).signal.aborted).toBe(true);
    expect(getRequest(2).query).toMatchObject({
      from: '2026-03-02',
      after: undefined,
    });
    expect(history.current().tradeCount).toBe(0);
  });
});
