import { useMemo } from 'react';
import { watchBalances } from '@repo/core';
import { accountAuth, useAuthStore } from '../../stores/auth';
import { useStream } from '../../hooks/use-stream';

/** The live balances of the signed-in account; empty when signed out. */
export function useBalances() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const { data, loading, error } = useStream(
    useMemo(
      () => (isAuthenticated ? watchBalances(accountAuth) : null),
      [isAuthenticated],
    ),
  );
  return { balances: data ?? [], loading, error };
}
