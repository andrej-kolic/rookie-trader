import { publicWsSubscription } from 'ts-kraken';
import { filter, type Observable, scan, shareReplay } from 'rxjs';
import { withReconnect } from '../kraken/kraken-ws-api';
import { mapInstrumentPairs } from './instrument-mapper';
import type { TradingPair } from './trading-pair';

type TradingPairs = ReadonlyMap<string, TradingPair>;

const tradingPairs$ = withReconnect(
  'instrument',
  publicWsSubscription({
    channel: 'instrument',
    params: { snapshot: true },
  }).pipe(
    scan((pairs: TradingPairs | null, { type, data }) => {
      const changes = mapInstrumentPairs(data.pairs);
      if (type === 'snapshot') return changes;
      return pairs && new Map([...pairs, ...changes]);
    }, null),
    // No list until the snapshot arrives
    filter((pairs) => pairs !== null),
  ),
).pipe(shareReplay({ bufferSize: 1, refCount: true }));

/**
 * Emits all of Kraken's markets by symbol, such as `BTC/USD`, each time one of
 * them changes. Subscribers share one Kraken subscription, and a later one gets
 * the latest list at once.
 */
export function watchTradingPairs(): Observable<TradingPairs> {
  return tradingPairs$;
}
