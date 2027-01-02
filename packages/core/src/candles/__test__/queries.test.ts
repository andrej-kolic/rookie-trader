import { QueryClient } from '@tanstack/query-core';
import { publicRestRequest } from 'ts-kraken';
import type { Candle } from '../candle';
import { candleQueries } from '../queries';

vi.mock('ts-kraken', () => ({
  publicRestRequest: vi.fn<typeof publicRestRequest>(),
}));
const krakenRequest = vi.mocked(publicRestRequest);

const MINUTE = 60;
const query = candleQueries.list('BTC/USD', 1);
let client: QueryClient;

/** Kraken's next answer: a candle per start time, closing at this price. */
function answerOnce(times: number[], close = 100) {
  krakenRequest.mockResolvedValueOnce({
    'BTC/USD': times.map((time) => [
      time,
      '1',
      '1',
      '1',
      String(close),
      '1',
      '1',
      1,
    ]),
    last: times.at(-2) ?? 0,
  } as never);
}

const load = () => client.query(query);
const loadedCloses = () =>
  client
    .getQueryData<Candle[]>(query.queryKey)
    ?.map(({ timestamp, close }) => [timestamp / MINUTE, close]);
const requestedSince = () =>
  krakenRequest.mock.calls.map(
    ([request]) => (request.params as { since?: number }).since,
  );

beforeEach(() => {
  krakenRequest.mockReset();
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
});
afterEach(() => {
  client.clear();
});

describe('candleQueries.list', () => {
  it('requestsFromLastFinishedCandle_andUpdatesTheChangingOne_onRefresh', async () => {
    answerOnce([1 * MINUTE, 2 * MINUTE, 3 * MINUTE], 100);
    await load();
    answerOnce([2 * MINUTE, 3 * MINUTE, 4 * MINUTE], 200);
    await load();

    expect(requestedSince()).toEqual([undefined, 2 * MINUTE]);
    expect(loadedCloses()).toEqual([
      [1, 100],
      [2, 200],
      [3, 200],
      [4, 200],
    ]);
  });

  it('keepsTheSameList_whenRefreshBringsNothingNew', async () => {
    const cachedCandles = () => client.getQueryData(query.queryKey);
    answerOnce([1 * MINUTE, 2 * MINUTE]);
    await load();
    const first = cachedCandles();
    answerOnce([1 * MINUTE, 2 * MINUTE]);
    await load();

    expect(first).toHaveLength(2);
    expect(cachedCandles()).toBe(first);
  });

  it('dropsOldCandles_whenRefreshStartsAfterTheyEnd', async () => {
    answerOnce([1 * MINUTE, 2 * MINUTE], 100);
    await load();
    answerOnce([900 * MINUTE, 901 * MINUTE], 200);
    await load();

    expect(loadedCloses()).toEqual([
      [900, 200],
      [901, 200],
    ]);
  });

  it('keepsLoadedCandles_whenRefreshFails', async () => {
    answerOnce([1 * MINUTE], 100);
    await load();
    krakenRequest.mockRejectedValueOnce(new Error('Broken'));

    await expect(load()).rejects.toThrow('Broken');
    expect(loadedCloses()).toEqual([[1, 100]]);
  });

  it('fails_whenKrakenHasNoCandles', async () => {
    answerOnce([]);

    await expect(load()).rejects.toThrow(
      'No candle data found for pair: BTC/USD',
    );
  });

  it.each([
    [1, 15_000],
    [5, 75_000],
    [60, 300_000],
    [10080, 300_000],
  ] as const)('refreshes_%iMinuteCandles_every_%iMs', (interval, ms) => {
    expect(candleQueries.list('BTC/USD', interval).refetchInterval).toBe(ms);
  });
});
