/**
 * MSW handlers that stand in for Kraken: its candles, its public WebSocket and
 * the signed-in user's WebSocket. Each channel sends its snapshot and then
 * stays silent; a test sends more with `krakenPublic.broadcast(...)`.
 */

import { http, HttpResponse, ws } from 'msw';
import type { PrivateWsTypes, PublicWsTypes } from 'ts-kraken';
import * as z from 'zod';
import { getMockPrice, MOCK_MARKETS, MOCK_SYMBOLS, roundPrice } from './prices';

type PublicUpdate<
  Channel extends Parameters<
    typeof import('ts-kraken').publicWsSubscription
  >[0]['channel'],
> = PublicWsTypes.PublicSubscriptionUpdate<Channel>;

export const krakenPublic = ws.link('wss://ws.kraken.com/v2');
const krakenPrivate = ws.link('wss://ws-auth.kraken.com/v2');

const CANDLES_PER_REPLY = 721;
const DEFAULT_DEPTH = 10;

const requestSchema = z.object({
  method: z.string(),
  params: z.object({
    channel: z.string(),
    symbol: z.array(z.string()).default([]),
    depth: z.number().default(DEFAULT_DEPTH),
  }),
});

type Subscription = z.infer<typeof requestSchema>['params'];

/** Returns the subscription a message asks for, or `null` for any other one. */
function readSubscription(data: unknown): Subscription | null {
  if (typeof data !== 'string') return null;
  const { method, params } = requestSchema.parse(JSON.parse(data));
  return method === 'subscribe' ? params : null;
}

const createPair = (
  symbol: string,
): PublicUpdate<'instrument'>['data']['pairs'][number] => {
  const [base = '', quote = ''] = symbol.split('/');
  return {
    symbol,
    base,
    quote,
    status: 'online',
    qty_min: 0.0001,
    cost_min: 0.5,
    cost_precision: 5,
    qty_increment: 0.00000001,
    qty_precision: 8,
    price_increment: 0.01,
    price_precision: 2,
    marginable: true,
    margin_initial: 0.2,
    position_limit_long: 100,
    position_limit_short: 100,
    has_index: true,
  };
};

/** Returns a market's ticker at a price, as Kraken sends it. */
function createTicker(symbol: string, last: number) {
  return {
    channel: 'ticker',
    type: 'snapshot',
    data: [
      {
        symbol,
        last,
        bid: roundPrice(last * 0.9999),
        bid_qty: 1.5,
        ask: roundPrice(last * 1.0001),
        ask_qty: 2.5,
        high: roundPrice(last * 1.03),
        low: roundPrice(last * 0.97),
        volume: 1234.5,
        vwap: last,
        change: roundPrice(last * 0.01),
        change_pct: 1.01,
      },
    ],
  } satisfies PublicUpdate<'ticker'>;
}

/** Returns a full order book around a price, as Kraken sends it. */
export function createBook(symbol: string, price: number, depth: number) {
  const createSide = (direction: 1 | -1) =>
    Array.from({ length: depth }, (_, index) => ({
      price: roundPrice(price * (1 + direction * 0.0001 * (index + 1))),
      qty: ((index % 5) + 1) / 2,
    }));
  return {
    channel: 'book',
    type: 'snapshot',
    data: [
      {
        symbol,
        bids: createSide(-1),
        asks: createSide(1),
        checksum: 0,
        timestamp: new Date().toISOString(),
      },
    ],
  } satisfies PublicUpdate<'book'>;
}

/** Returns what Kraken sends first on a public channel. */
function createPublicSnapshots({ channel, symbol, depth }: Subscription) {
  switch (channel) {
    case 'instrument':
      return [
        {
          channel,
          type: 'snapshot',
          data: { assets: [], pairs: MOCK_SYMBOLS.map(createPair) },
        },
      ];
    case 'ticker':
      return symbol.map((name) =>
        createTicker(name, getMockPrice(name, Date.now())),
      );
    case 'book':
      return symbol.map((name) =>
        createBook(name, getMockPrice(name, Date.now()), depth),
      );
    default:
      throw new Error(`The fake Kraken has no public channel "${channel}".`);
  }
}

const BALANCES = [
  { asset: 'BTC', balance: 1.5 },
  { asset: 'USD', balance: 25_000 },
];

const EXECUTIONS: Partial<
  PrivateWsTypes.PrivateSubscriptionUpdate<'executions'>['data'][number]
>[] = [
  {
    exec_type: 'new',
    order_id: 'MOCK-ORDER-1',
    symbol: 'BTC/USD',
    side: 'buy',
    order_type: 'limit',
    limit_price: 55_000,
    order_qty: 0.25,
    cum_qty: 0,
    order_status: 'new',
    timestamp: '2026-09-30T10:00:00.000Z',
  },
  {
    exec_type: 'trade',
    exec_id: 'MOCK-TRADE-1',
    order_id: 'MOCK-ORDER-0',
    symbol: 'ETH/USD',
    side: 'sell',
    last_price: 3_100,
    last_qty: 2,
    cost: 6_200,
    fees: [{ asset: 'USD', qty: 9.92 }],
    timestamp: '2026-09-30T09:00:00.000Z',
  },
];

/** Returns what Kraken sends first on a channel of the signed-in user. */
function createPrivateSnapshot({ channel }: Subscription) {
  switch (channel) {
    case 'balances':
      return { channel, type: 'snapshot', data: BALANCES };
    case 'executions':
      return { channel, type: 'snapshot', data: EXECUTIONS };
    default:
      throw new Error(`The fake Kraken has no private channel "${channel}".`);
  }
}

/**
 * Returns candles as Kraken does, oldest first:
 * `[time, open, high, low, close, vwap, volume, number of trades]`. `since` and
 * the times are in seconds.
 */
function createCandles(symbol: string, minutes: number, since: number) {
  const seconds = minutes * 60;
  const newest = Math.floor(Date.now() / 1000 / seconds) * seconds;
  return Array.from({ length: CANDLES_PER_REPLY }, (_, index) => {
    const time = newest - (CANDLES_PER_REPLY - 1 - index) * seconds;
    const open = getMockPrice(symbol, time * 1000);
    const close = getMockPrice(symbol, (time + seconds) * 1000);
    return [
      time,
      String(open),
      String(roundPrice(Math.max(open, close) * 1.001)),
      String(roundPrice(Math.min(open, close) * 0.999)),
      String(close),
      String(open),
      String((index % 7) + 1),
      10,
    ] as const;
  }).filter(([time]) => time > since);
}

/** Creates Kraken's candles and both WebSockets. */
export function createKrakenHandlers() {
  return [
    http.get('https://api.kraken.com/0/public/OHLC', ({ request }) => {
      const params = new URL(request.url).searchParams;
      const pair = params.get('pair') ?? '';
      if (!(pair in MOCK_MARKETS)) {
        return HttpResponse.json({ error: ['EQuery:Unknown asset pair'] });
      }
      const candles = createCandles(
        pair,
        Number(params.get('interval')),
        Number(params.get('since')),
      );
      return HttpResponse.json({
        error: [],
        result: { [pair]: candles, last: candles.at(-2)?.[0] ?? 0 },
      });
    }),

    krakenPublic.addEventListener('connection', ({ client }) => {
      const send = (message: unknown) => {
        client.send(JSON.stringify(message));
      };
      // Kraken sends its status on every connection, without a subscription.
      send({
        channel: 'status',
        type: 'update',
        data: [
          {
            system: 'online',
            api_version: 'v2',
            connection_id: 1,
            version: '2.0.10',
          },
        ],
      });
      client.addEventListener('message', ({ data }) => {
        const subscription = readSubscription(data);
        if (subscription) createPublicSnapshots(subscription).forEach(send);
      });
    }),

    krakenPrivate.addEventListener('connection', ({ client }) => {
      client.addEventListener('message', ({ data }) => {
        const subscription = readSubscription(data);
        if (!subscription) return;
        client.send(JSON.stringify(createPrivateSnapshot(subscription)));
      });
    }),
  ];
}
