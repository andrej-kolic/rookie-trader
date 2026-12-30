import { useEffect, useState } from 'react';
import { getLogger } from '@repo/commons';
import { subscribeToBalances } from '../api/kraken-ws-api';
import { mapBalance } from '../mappers/balance-mapper';
import { toError } from '../utils/error-utils';
import type { Balance } from '../domain/Balance';
import type { Subscription } from 'rxjs';
import { useAuthStore } from '../state/auth-store';

const log = getLogger('web:hooks:use-balances');

export interface BalancesState {
  balances: Balance[];
  loading: boolean;
  error: Error | null;
}

/**
 * Business hook: Subscribe to real-time balance updates
 * Automatically manages WebSocket subscription lifecycle
 * Accumulates balance updates to maintain complete state
 *
 * @returns Balances state with loading and error handling
 */
export function useBalances(): BalancesState {
  const [balancesMap, setBalancesMap] = useState<Map<string, Balance>>(
    new Map(),
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  useEffect(() => {
    let isMounted = true;
    let subscription: Subscription | null = null;

    // Only subscribe when authenticated
    if (!isAuthenticated) {
      // WebSocket subscription legitimately requires setting state
      // This syncs React state with external WebSocket system
      // oxlint-disable-next-line react/set-state-in-effect -- syncs with the stream it opens
      setBalancesMap(new Map());
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);

    const subscribe = () => {
      if (subscription) {
        subscription.unsubscribe();
        subscription = null;
      }

      subscription = subscribeToBalances(
        () => useAuthStore.getState().session?.token ?? null,
      ).subscribe({
        next: (update) => {
          if (!isMounted) return;

          const newBalances = update.data.map(mapBalance);

          setBalancesMap((prevMap) => {
            const nextMap = new Map(prevMap);
            newBalances.forEach((balance) => {
              nextMap.set(balance.asset, balance);
            });
            return nextMap;
          });

          setLoading(false);
        },
        error: (err) => {
          if (!isMounted) return;
          log.error('Balances subscription error:', err);
          setError(toError(err));
          setLoading(false);
        },
      });
    };

    subscribe();

    return () => {
      isMounted = false;
      if (subscription) {
        subscription.unsubscribe();
      }
    };
  }, [isAuthenticated]);

  return {
    balances: Array.from(balancesMap.values()),
    loading,
    error,
  };
}
