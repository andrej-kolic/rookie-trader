/**
 * MSW handlers that stand in for the backend (`rookie-api`): sign-in and past
 * trades. The trades are made up from their number, so none are stored.
 */

import { http, HttpResponse } from 'msw';
import { HISTORY_FIRST_DAY } from '../trade-history/trade-history-filter';
import type { TradeRow } from '../trade-history/trade-history-api';
import { getMockPrice } from './prices';

const SESSION_TOKEN = 'mock-session';

const FIRST_TRADE_AT = Date.parse(HISTORY_FIRST_DAY);
const MS_BETWEEN_TRADES = 60_000;

/** One trade a minute: number 1 is at 00:00 on the first stored day. */
const getTradeTime = (id: number) =>
  FIRST_TRADE_AT + (id - 1) * MS_BETWEEN_TRADES;

/** Returns the number of the first trade at or after a time. */
const getFirstTradeFrom = (time: number) =>
  Math.max(1, Math.ceil((time - FIRST_TRADE_AT) / MS_BETWEEN_TRADES) + 1);

function createTrade(market: string, id: number): TradeRow {
  const time = getTradeTime(id);
  return {
    time: new Date(time).toISOString(),
    price: getMockPrice(market, time),
    volume: ((id % 9) + 1) / 100,
    side: id % 3 === 0 ? 'sell' : 'buy',
    order_type: id % 4 === 0 ? 'market' : 'limit',
    trade_id: id,
  };
}

interface TradeRange {
  first: number;
  last: number;
}

/** Returns the first and last trade from `from` on and before `to`. */
function getRange(params: URLSearchParams): TradeRange {
  return {
    first: getFirstTradeFrom(Date.parse(params.get('from') ?? '')),
    last: getFirstTradeFrom(Date.parse(params.get('to') ?? '')) - 1,
  };
}

/**
 * Reads `after` or `before`, such as `2026-03-01T00:00:00.000Z,84961`, and
 * returns the number of the first trade that is not before it. The number of a
 * time that was jumped to is 0, so then the trade at that time counts.
 */
function readPosition(value: string): { first: number; isTrade: boolean } {
  const [time = '', id] = value.split(',');
  return {
    first: getFirstTradeFrom(Date.parse(time)),
    isTrade: Number(id) > 0,
  };
}

/** Returns the numbers of the requested trades, in the order they are sent. */
function getTradeIds(params: URLSearchParams): number[] {
  const limit = Number(params.get('limit'));
  const after = params.get('after');
  const before = params.get('before');
  const { first, last } = getRange(params);

  if (before !== null) {
    const start = Math.min(last, readPosition(before).first - 1);
    const count = Math.max(0, Math.min(limit, start - first + 1));
    return Array.from({ length: count }, (_, index) => start - index);
  }

  const position = after === null ? null : readPosition(after);
  const start = position
    ? Math.max(first, position.first + (position.isTrade ? 1 : 0))
    : first;
  const count = Math.max(0, Math.min(limit, last - start + 1));
  return Array.from({ length: count }, (_, index) => start + index);
}

/** Creates the backend at `baseUrl`. Any API key and secret sign in. */
export function createBackendHandlers(baseUrl: string) {
  return [
    http.post(`${baseUrl}/login`, () =>
      HttpResponse.json({ token: SESSION_TOKEN }),
    ),

    http.get(`${baseUrl}/ws-token`, ({ request }) =>
      request.headers.get('Authorization') === `Bearer ${SESSION_TOKEN}`
        ? HttpResponse.json({ result: { token: 'mock-ws-token' } })
        : HttpResponse.json({ message: 'Invalid session' }, { status: 401 }),
    ),

    http.get(`${baseUrl}/trades/count`, ({ request }) => {
      const { first, last } = getRange(new URL(request.url).searchParams);
      return HttpResponse.json({ count: Math.max(0, last - first + 1) });
    }),

    http.get(`${baseUrl}/trades`, ({ request }) => {
      const params = new URL(request.url).searchParams;
      const market = params.get('market') ?? '';
      const lines = getTradeIds(params).map((id) =>
        JSON.stringify(createTrade(market, id)),
      );
      return HttpResponse.text([...lines, '{"done":true}', ''].join('\n'));
    }),
  ];
}
