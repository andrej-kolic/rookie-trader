/**
 * The app's sign-in store, saved in `localStorage`, and the hook components
 * read it with.
 */

import { useStore } from 'zustand';
import { type AccountAuth, createAuthStore, type AuthState } from '@repo/core';
import { apiBaseUrl } from '../config/api';

export const authStore = createAuthStore({
  baseUrl: apiBaseUrl,
  getStorage: () => localStorage,
});

/** What `core`'s account streams need to connect for the signed-in user. */
export const accountAuth: AccountAuth = {
  baseUrl: apiBaseUrl,
  getAuthToken: () => authStore.getState().session?.token ?? null,
};

/**
 * The part of the sign-in state `selector` picks; the component re-renders when
 * it changes.
 */
export function useAuthStore<T>(selector: (state: AuthState) => T): T {
  return useStore(authStore, selector);
}
