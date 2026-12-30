import {
  clearRequests,
  countRequests,
  getRequest,
} from '../../../test/fake-trade-server';
import { createTradeHistory } from '../trade-history';
import type { TradeHistoryFilter } from '../trade-history-filter';

const MARCH: TradeHistoryFilter = {
  market: 'BTC/USD',
  from: '2026-03-01',
  to: '2026-03-31',
};
const PIECE = 10_000;
const BROKEN = 'The connection broke before all trades arrived.';

const createHistory = (
  filter = MARCH,
  options?: Parameters<typeof createTradeHistory>[2],
) => createTradeHistory('https://api.test', filter, options);

/** Answers a request with this many trades and ends it. */
async function answer(index: number, rows: number) {
  await getRequest(index).send({ rows });
  await getRequest(index).send({ end: true });
}

beforeEach(clearRequests);

describe('createTradeHistory', () => {
  it('addsNextPieceAfterTheLastTrade', async () => {
    const history = createHistory();
    await answer(0, PIECE);

    history.loadMore('later');
    expect(getRequest(1).query.after).toMatchObject({ id: PIECE });
    await answer(1, 5);

    const { later, laterCount, hasMore } = history.getState();
    expect(laterCount).toBe(PIECE + 5);
    expect(later.map((trade) => trade.id)).toEqual(
      Array.from({ length: PIECE + 5 }, (_, i) => i + 1),
    );
    expect(hasMore).toEqual({ later: false, earlier: false });
  });

  it('makesOneRequestAtATime_whenAskedAgainWhileLoading', async () => {
    const history = createHistory();
    history.loadMore('later');
    await answer(0, PIECE);

    history.loadMore('later');
    history.loadMore('later');

    expect(countRequests()).toBe(2);
  });

  it('stopsAtTheEndOfThePeriod', async () => {
    const history = createHistory();
    await answer(0, 5);

    history.loadMore('later');

    expect(countRequests()).toBe(1);
  });

  it('isCompleteWithoutNewTrades_whenPeriodEndsExactlyAtAPiece', async () => {
    const history = createHistory();
    await answer(0, PIECE);
    history.loadMore('later');

    await getRequest(1).send({ end: true });

    expect(history.getState()).toMatchObject({
      laterCount: PIECE,
      hasMore: { later: false },
    });
  });

  it('requestsOnlyTheMissingTrades_whenRetriedAfterAnError', async () => {
    const history = createHistory();
    await getRequest(0).send({ rows: 3 });
    await getRequest(0).send({ breaks: true });

    history.loadMore('later');
    expect(countRequests()).toBe(1);
    history.retry();

    expect(getRequest(1).query).toMatchObject({
      after: { id: 3 },
      limit: PIECE - 3,
    });
    expect(history.getState()).toMatchObject({
      laterCount: 3,
      loading: { later: true },
      error: null,
    });
  });

  it('abortsTheRequestAndKeepsItsState_whenStopped', async () => {
    const history = createHistory();
    await getRequest(0).send({ rows: 3 });
    const listener = vi.fn<() => void>();
    history.subscribe(listener);

    history.stop();
    await answer(0, 5);
    history.loadMore('later');
    history.retry();

    expect(getRequest(0).signal.aborted).toBe(true);
    expect(countRequests()).toBe(1);
    expect(listener).not.toHaveBeenCalled();
    expect(history.getState().laterCount).toBe(3);
  });

  it('startsNoRequest_whenAskedForMoreAfterStop', async () => {
    const history = createHistory();
    await answer(0, PIECE);

    history.stop();
    history.loadMore('later');

    expect(countRequests()).toBe(1);
  });
});

describe('createTradeHistory with maxTrades', () => {
  it('requestsOnlyWhatIsLeft_andStopsAtTheLimit', async () => {
    const history = createHistory(MARCH, { maxTrades: PIECE + 5 });
    await answer(0, PIECE);
    history.loadMore('later');
    expect(getRequest(1).query.limit).toBe(5);
    await answer(1, 5);

    history.loadMore('later');

    expect(countRequests()).toBe(2);
    expect(history.getState()).toMatchObject({
      laterCount: PIECE + 5,
      loading: { later: false },
      hasMore: { later: true },
    });
  });

  it('countsBothSidesTowardsTheLimit', async () => {
    const history = createHistory(
      { ...MARCH, at: '2026-03-15T14:00' },
      { maxTrades: 2 * PIECE },
    );
    await answer(0, PIECE);
    await answer(1, PIECE);

    history.loadMore('earlier');
    history.loadMore('later');

    expect(countRequests()).toBe(2);
  });

  it('keepsLoadingPast500000Trades_withoutIt', async () => {
    const history = createHistory();
    for (let index = 0; index <= 50; index++) {
      history.loadMore('later');
      await answer(index, PIECE);
    }

    expect(history.getState().laterCount).toBe(51 * PIECE);
  });
});

describe('createTradeHistory with intervalMs', () => {
  let now = 1000;

  beforeEach(() => {
    now = 1000;
    vi.spyOn(Date, 'now').mockImplementation(() => now);
  });
  afterEach(() => {
    vi.mocked(Date.now).mockRestore();
  });

  /** Sends one trade at each of these times and returns the counts emitted. */
  async function countsAt(times: number[], intervalMs?: number) {
    const history = createHistory(MARCH, { intervalMs });
    const counts: number[] = [];
    history.subscribe(({ laterCount }) => counts.push(laterCount));
    for (const time of times) {
      now = time;
      await getRequest(0).send({ rows: 1 });
    }
    return counts;
  }

  it('updatesAtMostEvery100Ms_byDefault', async () => {
    expect(await countsAt([1000, 1050, 1099, 1100])).toEqual([1, 4]);
  });

  it('updatesForEveryGroup_whenZero', async () => {
    expect(await countsAt([1000, 1000, 1000], 0)).toEqual([1, 2, 3]);
  });

  it('includesSkippedTrades_whenTheRequestEnds', async () => {
    const history = createHistory();
    await getRequest(0).send({ rows: 1 });
    await getRequest(0).send({ rows: 1 });
    expect(history.getState().laterCount).toBe(1);

    await getRequest(0).send({ end: true });

    expect(history.getState().laterCount).toBe(2);
  });
});

describe('createTradeHistory after a jump', () => {
  const JUMP = { ...MARCH, at: '2026-03-15T14:00' };
  // Both requests start at once.
  const LATER = 0;
  const EARLIER = 1;

  it('requestsBothSidesOfTheTimeAtOnce', () => {
    createHistory(JUMP);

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
    const history = createHistory(JUMP);

    await getRequest(EARLIER).send({ rows: 3 });

    const { earlier, earlierCount, earlierReserved } = history.getState();
    expect(earlier.map((trade) => trade.id)).toEqual([-1, -2, -3]);
    expect(earlierCount).toBe(3);
    expect(earlierReserved).toBe(PIECE);
  });

  it('releasesUnusedRows_atTheStartOfThePeriod', async () => {
    const history = createHistory(JUMP);

    await answer(EARLIER, 3);

    expect(history.getState()).toMatchObject({
      earlierReserved: 3,
      hasMore: { later: true, earlier: false },
    });
  });

  it('continuesBeforeTheEarliestTrade', async () => {
    const history = createHistory(JUMP);
    await answer(EARLIER, PIECE);

    history.loadMore('earlier');

    expect(getRequest(2).query.before).toMatchObject({ id: -PIECE });
    expect(history.getState().earlierReserved).toBe(2 * PIECE);
  });

  it('keepsEarlierTradesAndRows_whenTheirRequestBreaks', async () => {
    const history = createHistory(JUMP);
    await answer(LATER, 2);
    await getRequest(EARLIER).send({ rows: 3 });
    await getRequest(EARLIER).send({ breaks: true });
    expect(history.getState()).toMatchObject({
      laterCount: 2,
      earlierCount: 3,
      earlierReserved: PIECE,
      error: { message: BROKEN },
    });

    history.retry();

    expect(countRequests()).toBe(3);
    expect(getRequest(2).query).toMatchObject({
      before: { id: -3 },
      limit: PIECE - 3,
    });
  });

  it('retriesBothSides_whenBothBroke', async () => {
    const history = createHistory(JUMP);
    await getRequest(LATER).send({ error: 'Broken' });
    await getRequest(EARLIER).send({ error: 'Broken' });

    history.retry();

    expect(countRequests()).toBe(4);
    expect(history.getState().error).toBeNull();
  });
});
