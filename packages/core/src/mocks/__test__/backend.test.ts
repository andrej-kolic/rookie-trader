import { getResponse } from 'msw';
import {
  countTrades,
  streamTrades,
} from '../../trade-history/trade-history-api';
import type { TradesQuery } from '../../trade-history/trade-history-api';
import { createBackendHandlers } from '../backend';

const BASE_URL = 'https://api.test';
const PERIOD = { market: 'BTC/USD', from: '2026-03-01', to: '2026-03-02' };
// 59 days of one trade a minute come before 1 March.
const FIRST_ID = 59 * 24 * 60 + 1;

vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
  const response = await getResponse(
    createBackendHandlers(BASE_URL),
    new Request(input, init),
  );
  return response ?? Response.error();
});

const { signal } = new AbortController();

async function getIds(query: Partial<TradesQuery>): Promise<number[]> {
  const ids: number[] = [];
  const request = { ...PERIOD, limit: 3, ...query };
  for await (const rows of streamTrades(BASE_URL, request, signal)) {
    ids.push(...rows.map((row) => row.trade_id));
  }
  return ids;
}

describe('fake backend', () => {
  it('countsTheTradesOfThePeriod', async () => {
    expect(await countTrades(BASE_URL, PERIOD, signal)).toBe(24 * 60);
  });

  it('startsAtThePeriod_withoutAPosition', async () => {
    expect(await getIds({})).toEqual([FIRST_ID, FIRST_ID + 1, FIRST_ID + 2]);
  });

  it('continuesAfterATrade', async () => {
    const after = { time: '2026-03-01T00:02:00.000Z', id: FIRST_ID + 2 };

    expect(await getIds({ after })).toEqual([
      FIRST_ID + 3,
      FIRST_ID + 4,
      FIRST_ID + 5,
    ]);
  });

  it('goesBackFromATrade_newestFirst', async () => {
    const before = { time: '2026-03-01T00:02:00.000Z', id: FIRST_ID + 2 };

    expect(await getIds({ before })).toEqual([FIRST_ID + 1, FIRST_ID]);
  });

  it('meetsTheLaterTradesWithoutAGap_whenJumpingToATime', async () => {
    const time = '2026-03-01T10:00:00Z';

    const [later] = await getIds({ from: time });
    const [earlier] = await getIds({ before: { time, id: 0 } });

    expect(later).toBe(FIRST_ID + 600);
    expect(earlier).toBe(FIRST_ID + 599);
  });

  it('stopsAtTheEndOfThePeriod', async () => {
    const after = { time: '2026-03-01T23:58:00.000Z', id: FIRST_ID + 1438 };

    expect(await getIds({ after })).toEqual([FIRST_ID + 1439]);
  });
});
