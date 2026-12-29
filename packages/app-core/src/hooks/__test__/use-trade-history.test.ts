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

    const { later, laterCount, hasMore } = history.current();
    expect(laterCount).toBe(PIECE + 5);
    expect(later.map((trade) => trade.id)).toEqual(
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
      laterCount: PIECE,
      hasMore: { later: false },
    });
  });

  it('requestsOnlyTheMissingTrades_whenRetriedAfterAnError', async () => {
    const history = renderHistory();
    await getRequest(0).send({ rows: 3 });
    await getRequest(0).send({ error: 'Broken' });

    history.loadMore();
    expect(countRequests()).toBe(1);
    history.retry();

    expect(getRequest(1).query).toMatchObject({
      after: { id: 3 },
      limit: PIECE - 3,
    });
    expect(history.current()).toMatchObject({
      laterCount: 3,
      loading: { later: true },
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
      laterCount: MAX_TRADES,
      loading: { later: false },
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
    expect(history.current().laterCount).toBe(0);
  });
});

describe('useTradeHistory after a jump', () => {
  const JUMP = { ...MARCH, at: '2026-03-15T14:00' };
  // Both requests start at once.
  const LATER = 0;
  const EARLIER = 1;

  it('requestsBothSidesOfTheTimeAtOnce', () => {
    renderHistory(JUMP);

    expect(countRequests()).toBe(2);
    expect(getRequest(LATER).query).toMatchObject({
      from: '2026-03-15T14:00:00Z',
      to: '2026-04-01',
      limit: PIECE,
    });
    expect(getRequest(EARLIER).query).toMatchObject({
      from: '2026-03-01',
      before: { time: '2026-03-15T14:00:00Z', id: 0 },
      limit: PIECE,
    });
  });

  it('returnsEarlierTradesWhileTheyArrive_andReservesTheWholePiece', async () => {
    const history = renderHistory(JUMP);

    await getRequest(EARLIER).send({ rows: 3 });

    const { earlier, earlierCount, earlierReserved } = history.current();
    expect(earlier.map((trade) => trade.id)).toEqual([-1, -2, -3]);
    expect(earlierCount).toBe(3);
    expect(earlierReserved).toBe(PIECE);
  });

  it('releasesUnusedRows_atTheStartOfThePeriod', async () => {
    const history = renderHistory(JUMP);

    await answer(EARLIER, 3);

    expect(history.current()).toMatchObject({
      earlierReserved: 3,
      hasMore: { later: true, earlier: false },
    });
  });

  it('continuesBeforeTheEarliestTrade', async () => {
    const history = renderHistory(JUMP);
    await answer(EARLIER, PIECE);

    history.loadMore('earlier');

    expect(getRequest(2).query.before).toMatchObject({ id: -PIECE });
    expect(history.current().earlierReserved).toBe(2 * PIECE);
  });

  it('keepsEarlierTradesAndRows_whenTheirRequestBreaks', async () => {
    const history = renderHistory(JUMP);
    await answer(LATER, 2);
    await getRequest(EARLIER).send({ rows: 3 });
    await getRequest(EARLIER).send({ error: 'Broken' });
    expect(history.current()).toMatchObject({
      laterCount: 2,
      earlierCount: 3,
      earlierReserved: PIECE,
      error: { message: 'Broken' },
    });

    history.retry();

    expect(countRequests()).toBe(3);
    expect(getRequest(2).query).toMatchObject({
      before: { id: -3 },
      limit: PIECE - 3,
    });
  });

  it('retriesBothSides_whenBothBroke', async () => {
    const history = renderHistory(JUMP);
    await getRequest(LATER).send({ error: 'Broken' });
    await getRequest(EARLIER).send({ error: 'Broken' });

    history.retry();

    expect(countRequests()).toBe(4);
    expect(history.current().error).toBeNull();
  });

  it('countsBothSidesTowardsTheMostTrades', async () => {
    const history = renderHistory(JUMP);
    await answer(LATER, PIECE);
    await answer(EARLIER, PIECE);
    for (let index = 2; index < MAX_TRADES / PIECE; index++) {
      history.loadMore('later');
      await answer(index, PIECE);
    }

    history.loadMore('earlier');
    history.loadMore('later');

    expect(countRequests()).toBe(MAX_TRADES / PIECE);
  });
});
