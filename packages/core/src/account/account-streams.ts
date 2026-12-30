import { privateWsSubscription } from 'ts-kraken';
import { map, type Observable, scan, switchMap } from 'rxjs';
import { type AccountAuth, sharedWsToken } from '../auth/ws-token';
import { withReconnect } from '../kraken/kraken-ws-api';
import type { Balance } from './balance';
import { mapBalance } from './balance-mapper';
import { applyExecutions, EMPTY_EXECUTIONS } from './execution-mapper';
import type { Order } from './order';
import type { Trade } from './trade';

/**
 * Emits all balances of the signed-in account each time one of them changes:
 * `[Balance('BTC', 1.5), Balance('USD', 200)]`.
 */
export function watchBalances(auth: AccountAuth): Observable<Balance[]> {
  return withReconnect(
    'balances',
    sharedWsToken(auth).pipe(
      switchMap((token) =>
        privateWsSubscription({ channel: 'balances' }, token),
      ),
      switchMap((updates$) => updates$),
      scan((balances, update) => {
        const next = new Map(balances);
        for (const balance of update.data.map(mapBalance)) {
          next.set(balance.asset, balance);
        }
        return next;
      }, new Map<string, Balance>()),
      map((balances) => [...balances.values()]),
    ),
  );
}

export interface Executions {
  /** Open orders, newest first. */
  openOrders: Order[];
  /** The 50 most recent fills, newest first. */
  trades: Trade[];
}

/**
 * Emits the open orders and recent fills of the signed-in account each time an
 * order or a fill is reported.
 */
export function watchExecutions(auth: AccountAuth): Observable<Executions> {
  return withReconnect(
    'executions',
    sharedWsToken(auth).pipe(
      switchMap((token) =>
        privateWsSubscription(
          {
            channel: 'executions',
            params: { snap_orders: true, snap_trades: true },
          },
          token,
        ),
      ),
      switchMap((updates$) => updates$),
      scan(applyExecutions, EMPTY_EXECUTIONS),
      map(({ orders, trades }) => {
        const openOrders = [...orders.values()];
        openOrders.sort(
          (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
        );
        return { openOrders, trades: [...trades] };
      }),
    ),
  );
}
