import * as Kraken from 'ts-kraken';
import type { Heartbeat } from 'ts-kraken/dist/types/ws';
import { type Observable, share, timer } from 'rxjs';
import { repeat, retry, switchMap, tap } from 'rxjs/operators';
import { getLogger } from '@repo/commons';

const log = getLogger('core:kraken:kraken-ws-api');

const RECONNECT_DELAY_MS = 3000;

/**
Used to fix Strict Mode's "WebSocket is closed before the connection is
established"
error when subscribing to WebSocket channels immediately after connection.
this is a workaround for the issue, not a solution
*/
const SUBSCRIPTION_DEBOUNCE_MS = 100;

/**
 * Keeps a Kraken stream open: resubscribes 3 seconds after the socket drops,
 * whether it failed (error) or was closed cleanly by either side (the stream
 * completes). Kraken then sends a new snapshot, so state that `source$` builds
 * up from messages starts again from that snapshot.
 *
 * Subscribers never see a failure, so each one is logged here, with `name`,
 * such as `ticker BTC/USD`. At `debug` level, each subscribe, close and
 * unsubscribe is logged too
 */
export function withReconnect<T>(
  name: string,
  source$: Observable<T>,
): Observable<T> {
  return timer(SUBSCRIPTION_DEBOUNCE_MS).pipe(
    switchMap(() =>
      source$.pipe(
        tap({
          subscribe: () => {
            log.debug(`${name} subscribing`);
          },
          unsubscribe: () => {
            log.debug(`${name} unsubscribed`);
          },
          complete: () => {
            log.debug(`${name} closed, reconnecting`);
          },
          error: (error) => {
            log.warn(`${name} failed, reconnecting:`, error);
          },
        }),
      ),
    ),
    repeat({
      delay: RECONNECT_DELAY_MS,
    }),
    retry({
      delay: RECONNECT_DELAY_MS,
    }),
  );
}

const connectionShared$ = withReconnect(
  'connection',
  Kraken.publicWsConnected$,
).pipe(share());

/**
 * Subscribe to WebSocket connection event
 * Returns RxJS Observable that emits when the WebSocket connection is
 * established
 *
 * @unused No client shows the connection's state yet.
 * @returns Observable stream of connection events
 */
export function subscribeToConnection(): Observable<unknown> {
  return connectionShared$;
}

const disconnectionShared$ = withReconnect(
  'disconnection',
  Kraken.publicWsDisconnected$,
).pipe(share());

/**
 * Subscribe to WebSocket disconnection event
 * Returns RxJS Observable that emits when the WebSocket connection is closed
 *
 * @unused No client shows the connection's state yet.
 * @returns Observable stream of disconnection events
 */
export function subscribeToDisconnection(): Observable<unknown> {
  return disconnectionShared$;
}

const heartbeatShared$ = withReconnect(
  'heartbeat',
  Kraken.publicWsHeartbeat$,
).pipe(share());

/**
 * Subscribe to WebSocket heartbeat event
 * Returns RxJS Observable that emits when a heartbeat is received
 *
 * @unused No client checks yet whether a silent connection is still alive.
 * @returns Observable stream of heartbeat events
 */
export function subscribeToHeartbeat(): Observable<Heartbeat.Update> {
  return heartbeatShared$;
}
