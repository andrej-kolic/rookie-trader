/** @jest-environment node */
import {
  countTrades,
  streamTrades,
  type TradeRow,
  type TradesQuery,
} from '../trade-history-api';

jest.mock('../../utils/environment', () => ({
  getEnvironmentVariables: () => ({
    APP_REACT_KRAKEN_PROXY_URL: 'https://api.test',
  }),
}));

const QUERY = {
  market: 'BTC/USD',
  from: '2026-03-01',
  to: '2026-04-01',
  limit: 2,
};

const trade = (id: number): TradeRow => ({
  time: '2026-03-01T00:00:00.037811Z',
  price: 66985.7,
  volume: 0.00001471,
  side: 'buy',
  order_type: 'limit',
  trade_id: id,
});
const line = (value: unknown) => `${JSON.stringify(value)}\n`;
const DONE = line({ done: true });

const fetchMock = jest.spyOn(globalThis, 'fetch');

/** Answers with the given chunks, and then ends or breaks the stream. */
function respond(chunks: string[], { breaks = false } = {}) {
  const encoder = new TextEncoder();
  let next = 0;
  const body = new ReadableStream<Uint8Array>({
    pull(controller) {
      const chunk = chunks[next++];
      if (chunk !== undefined) controller.enqueue(encoder.encode(chunk));
      else if (breaks) controller.error(new Error('network error'));
      else controller.close();
    },
  });
  fetchMock.mockResolvedValue(new Response(body));
}

/** Collects what arrives until the end or the first error. */
async function collect(query: TradesQuery = QUERY) {
  const ids: number[][] = [];
  let error: unknown = null;
  try {
    for await (const rows of streamTrades(
      query,
      new AbortController().signal,
    )) {
      ids.push(rows.map((row) => row.trade_id));
    }
  } catch (caught) {
    error = caught;
  }
  return { ids, message: error instanceof Error ? error.message : null };
}

describe('streamTrades', () => {
  it('requestsMarketPeriodAndLimit', async () => {
    respond([DONE]);

    await collect();

    const url = new URL(fetchMock.mock.calls[0]?.[0] as string);
    expect(url.origin + url.pathname).toBe('https://api.test/trades');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      ...QUERY,
      limit: '2',
    });
  });

  it.each(['after', 'before'])(
    'requestsTrades_%s_givenTimeAndId',
    async (side) => {
      respond([DONE]);

      await collect({
        ...QUERY,
        [side]: { time: '2026-03-01T00:00:00.037811Z', id: 42 },
      });

      const url = new URL(fetchMock.mock.calls[0]?.[0] as string);
      expect(url.searchParams.get(side)).toBe('2026-03-01T00:00:00.037811Z,42');
    },
  );

  it('returnsTradesOfEachChunk_beforeTheResponseEnds', async () => {
    respond([line(trade(1)), line(trade(2)), DONE]);

    expect(await collect()).toEqual({ ids: [[1], [2]], message: null });
  });

  it('joinsTradesCutBetweenChunks', async () => {
    const text = line(trade(1)) + line(trade(2)) + DONE;
    respond(text.match(/[^]{1,7}/g) ?? []);

    expect(await collect()).toEqual({ ids: [[1], [2]], message: null });
  });

  it.each([
    ['ends without the last line', false],
    ['breaks', true],
  ])('returnsArrivedTradesThenFails_whenStream: %s', async (_name, breaks) => {
    respond([line(trade(1)), '{"time":'], { breaks });

    const { ids, message } = await collect();

    expect(ids).toEqual([[1]]);
    expect(message).toBe('The connection broke before all trades arrived.');
  });

  it('failsWithServerMessage_whenServerRejectsRequest', async () => {
    fetchMock.mockResolvedValue(
      new Response('{"status":"error","message":"Too many requests"}', {
        status: 429,
      }),
    );

    expect((await collect()).message).toBe('Too many requests');
  });

  it('failsWithStatus_whenServerErrorIsNotJson', async () => {
    fetchMock.mockResolvedValue(new Response('<html>', { status: 502 }));

    expect((await collect()).message).toMatch(/502/);
  });

  it('saysServerCannotBeReached_whenRequestFails', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));

    expect((await collect()).message).toBe('The server could not be reached.');
  });
});

describe('countTrades', () => {
  const PERIOD = { market: 'BTC/USD', from: '2026-03-01', to: '2026-04-01' };
  const count = () => countTrades(PERIOD, new AbortController().signal);

  it('returnsNumberOfTrades_forMarketAndPeriod', async () => {
    fetchMock.mockResolvedValue(new Response('{"count":1965071}'));

    expect(await count()).toBe(1965071);

    const url = new URL(fetchMock.mock.lastCall?.[0] as string);
    expect(url.origin + url.pathname).toBe('https://api.test/trades/count');
    expect(Object.fromEntries(url.searchParams)).toEqual(PERIOD);
  });

  it('failsWithServerMessage_whenServerRejectsRequest', async () => {
    fetchMock.mockResolvedValue(
      new Response('{"message":"Too many requests"}', { status: 429 }),
    );

    await expect(count()).rejects.toThrow('Too many requests');
  });

  it.each(['{}', 'null', '{"count":"5"}'])(
    'fails_whenAnswerHasNoNumber: %s',
    async (body) => {
      fetchMock.mockResolvedValue(new Response(body));

      await expect(count()).rejects.toThrow(/did not send the number/);
    },
  );
});
