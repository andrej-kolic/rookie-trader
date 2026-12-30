import { useEffect, useState } from 'react';
import type { Subscription } from 'rxjs';
import {
  applyExecutions,
  EMPTY_EXECUTIONS,
  type ExecutionsState,
  type Order,
  subscribeToExecutions,
  toError,
  type Trade,
} from '@repo/core';
import { apiBaseUrl } from '../config/api';
import { authStore, useAuthStore } from '../stores/auth';

export interface ExecutionsHookState {
  /** Open orders, newest first */
  openOrders: Order[];
  /** Recent fills, newest first */
  trades: Trade[];
  loading: boolean;
  error: Error | null;
}

/**
 * Business hook: open orders and recent fills of the signed-in account,
 * kept live from the private executions channel
 */
export function useExecutions(): ExecutionsHookState {
  const [state, setState] = useState<ExecutionsState>(EMPTY_EXECUTIONS);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  useEffect(() => {
    if (!isAuthenticated) {
      // Syncs React state with the external WebSocket system
      // oxlint-disable-next-line react/set-state-in-effect -- syncs with the stream it opens
      setState(EMPTY_EXECUTIONS);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);

    const subscription: Subscription = subscribeToExecutions(
      apiBaseUrl,
      () => authStore.getState().session?.token ?? null,
    ).subscribe({
      next: (update) => {
        setState((prev) => applyExecutions(prev, update));
        setLoading(false);
      },
      error: (err) => {
        setError(toError(err));
        setLoading(false);
      },
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [isAuthenticated]);

  const openOrders = Array.from(state.orders.values());
  openOrders.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

  return {
    openOrders,
    trades: [...state.trades],
    loading,
    error,
  };
}
