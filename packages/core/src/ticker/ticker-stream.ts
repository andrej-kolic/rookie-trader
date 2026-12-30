import { publicWsSubscription } from 'ts-kraken';
import { filter, map, type Observable, shareReplay } from 'rxjs';
import { withReconnect } from '../kraken/kraken-ws-api';
import type { Ticker } from './ticker';
import { mapTicker } from './ticker-mapper';

const tickers = new Map<string, Observable<Ticker>>();

/**
 * Emits the ticker of a market, such as `BTC/USD`, each time its price changes.
 * Subscribers to the same market share one Kraken subscription, and a later one
 * gets the latest ticker at once.
 */
export function watchTicker(symbol: string): Observable<Ticker> {
  const existing = tickers.get(symbol);
  if (existing) return existing;

  const ticker$ = withReconnect(
    `ticker ${symbol}`,
    publicWsSubscription({
      channel: 'ticker',
      params: { symbol: [symbol] },
    }).pipe(
      map((update) => update.data[0]),
      // ts-kraken passes on the messages of every subscribed market
      filter((ticker) => ticker?.symbol === symbol),
      map(mapTicker),
    ),
  ).pipe(shareReplay({ bufferSize: 1, refCount: true }));
  tickers.set(symbol, ticker$);
  return ticker$;
}
