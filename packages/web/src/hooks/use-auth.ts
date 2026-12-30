import { useEffect } from 'react';
import { authStore, useAuthStore } from '../stores/auth';

/**
 * The sign-in state and its actions. Restores the saved session when the
 * component mounts.
 */
export function useAuth() {
  const session = useAuthStore((state) => state.session);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isLoading = useAuthStore((state) => state.isLoading);
  const error = useAuthStore((state) => state.error);

  useEffect(() => {
    authStore.getState().restoreSession();
  }, []);

  const { login, logout, clearError } = authStore.getState();
  return {
    session,
    isAuthenticated,
    isLoading,
    error,
    login,
    logout,
    clearError,
  };
}
