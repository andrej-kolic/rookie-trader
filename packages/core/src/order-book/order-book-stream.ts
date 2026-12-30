import { publicWsSubscription } from 'ts-kraken';
import { filter, type Observable, scan, shareReplay, throttleTime } from 'rxjs';
import { withReconnect } from '../kraken/kraken-ws-api';
import type { OrderBook } from './order-book';
import { mapOrderBook, mergeOrderBookUpdate } from './order-book-mapper';

/** How many price levels Kraken sends per side. */
export type OrderBookDepth = 10 | 25 | 100 | 500 | 1000;

interface OrderBookOptions {
  /**
   * Shortest time between two books, 500 ms by default. Every Kraken message is
   * merged into the book either way. Pass 0 to get a book for each message, for
   * example in a trading bot.
   */
  intervalMs?: number;
}

const orderBooks = new Map<string, Observable<OrderBook>>();

function sharedOrderBook(
  symbol: string,
  depth: OrderBookDepth,
): Observable<OrderBook> {
  const key = `${symbol}-${depth}`;
  const existing = orderBooks.get(key);
  if (existing) return existing;

  const orderBook$ = withReconnect(
    `book ${key}`,
    publicWsSubscription({
      channel: 'book',
      params: { symbol: [symbol], depth },
    }).pipe(
      // ts-kraken passes on the messages of every subscribed market
      filter((update) => update.data[0].symbol === symbol),
      scan((book: OrderBook | null, { type, data: [change] }) => {
        if (type === 'snapshot') return mapOrderBook(change);
        return book && mergeOrderBookUpdate(book, change, depth);
      }, null),
      // Nothing to show until the snapshot arrives
      filter((book) => book !== null),
    ),
  ).pipe(shareReplay({ bufferSize: 1, refCount: true }));
  orderBooks.set(key, orderBook$);
  return orderBook$;
}

/**
 * Emits the order book of a market, such as `BTC/USD`, with `depth` price
 * levels per side. Subscribers to the same market and depth share one Kraken
 * subscription, and a later one gets the latest book at once.
 *
 * Watch a market at one depth at a time: Kraken's messages don't say which
 * depth they belong to, so two depths would mix.
 */
export function watchOrderBook(
  symbol: string,
  depth: OrderBookDepth = 10,
  { intervalMs = 500 }: OrderBookOptions = {},
): Observable<OrderBook> {
  const orderBook$ = sharedOrderBook(symbol, depth);
  if (intervalMs === 0) return orderBook$;
  return orderBook$.pipe(
    throttleTime(intervalMs, undefined, { leading: true, trailing: true }),
  );
}
