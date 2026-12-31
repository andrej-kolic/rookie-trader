import { useMemo } from 'react';
import { watchExecutions } from '@repo/core';
import { accountAuth, useAuthStore } from '../../stores/auth';
import { useStream } from '../../hooks/use-stream';

/**
 * The live open orders and recent fills of the signed-in account, newest first;
 * empty when signed out.
 */
export function useExecutions() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const { data, loading, error } = useStream(
    useMemo(
      () => (isAuthenticated ? watchExecutions(accountAuth) : null),
      [isAuthenticated],
    ),
  );
  return {
    openOrders: data?.openOrders ?? [],
    trades: data?.trades ?? [],
    loading,
    error,
  };
}
