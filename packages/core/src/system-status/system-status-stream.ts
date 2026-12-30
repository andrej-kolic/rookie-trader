import { publicWsStatus$ } from 'ts-kraken';
import { map, type Observable, shareReplay } from 'rxjs';
import { withReconnect } from '../kraken/kraken-ws-api';
import type { SystemStatus } from './system-status';
import { mapSystemStatus } from './system-status-mapper';

const systemStatus$ = withReconnect(
  'status',
  publicWsStatus$.pipe(map(mapSystemStatus)),
).pipe(shareReplay({ bufferSize: 1, refCount: true }));

/**
 * Emits the state of Kraken's trading engine when the socket connects and each
 * time it changes. Kraken doesn't repeat it, so a later subscriber gets the
 * latest one at once.
 */
export function watchSystemStatus(): Observable<SystemStatus> {
  return systemStatus$;
}
