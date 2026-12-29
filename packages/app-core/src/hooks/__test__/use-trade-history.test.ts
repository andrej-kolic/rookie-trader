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

function renderHistory(filter = MARCH) {
  const { result, rerender } = renderHook(useTradeHistory, {
    initialProps: filter,
  });
  return {
    current: () => result.current,
    rerender,
    loadMore: (direction: 'later' | 'earlier' = 'later') => {
      act(() => {
        result.current.loadMore(direction);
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

    const { trades, tradeCount, hasMore } = history.current();
    expect(tradeCount).toBe(PIECE + 5);
    expect(trades.map((trade) => trade.id)).toEqual(
      Array.from({ length: PIECE + 5 }, (_, i) => i + 1),
    );
    expect(hasMore).toEqual({ later: false, earlier: false });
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
      hasMore: { later: false },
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
      hasMore: { later: true },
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

describe('useTradeHistory after a jump', () => {
  const JUMP = { ...MARCH, at: '2026-03-15T14:00' };

  it('startsAtTheTime', () => {
    renderHistory(JUMP);

    expect(getRequest(0).query).toMatchObject({
      from: '2026-03-15T14:00:00Z',
      to: '2026-04-01',
    });
  });

  it('addsEarlierTradesBeforeTheFirstOne_onlyWhenAllHaveArrived', async () => {
    const history = renderHistory(JUMP);
    await answer(0, 2);
    const [firstLoaded] = history.current().trades;

    history.loadMore('earlier');
    expect(getRequest(1).query).toMatchObject({
      from: '2026-03-01',
      before: { id: firstLoaded?.id },
    });
    await getRequest(1).send({ rows: 3 });
    expect(history.current().tradeCount).toBe(2);
    await getRequest(1).send({ end: true });

    const { trades, tradeCount, earlierCount, hasMore } = history.current();
    expect(tradeCount).toBe(5);
    expect(earlierCount).toBe(3);
    expect(trades[3]).toBe(firstLoaded);
    expect(hasMore).toEqual({ later: false, earlier: false });
  });

  it('findsEarlierTrades_whenNoneFollowTheTime', async () => {
    const history = renderHistory(JUMP);
    await getRequest(0).send({ end: true });

    history.loadMore('earlier');

    expect(getRequest(1).query.before).toEqual({
      time: '2026-03-15T14:00:00Z',
      id: 0,
    });
  });

  it('dropsBrokenEarlierPiece_andRequestsItAgainOnRetry', async () => {
    const history = renderHistory(JUMP);
    await answer(0, 2);
    history.loadMore('earlier');
    await getRequest(1).send({ rows: 3 });
    await getRequest(1).send({ error: 'Broken' });
    expect(history.current()).toMatchObject({ tradeCount: 2, earlierCount: 0 });

    history.retry();

    expect(getRequest(2).query).toEqual(getRequest(1).query);
  });
});
