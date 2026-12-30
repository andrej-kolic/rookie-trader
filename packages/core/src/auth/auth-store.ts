/**
 * The user's sign-in, kept in a Zustand store that saves the session to the
 * storage each app passes in.
 */

import { createStore, type StoreApi } from 'zustand/vanilla';
import { getLogger } from '@repo/commons';

import { AuthSession } from './AuthSession';
import * as authApi from './auth-api';
import { resetWsToken } from './ws-token';

const log = getLogger('core:auth:auth-store');

const AUTH_STORAGE_KEY = 'kraken_auth_session';

/** The part of the browser's `Storage` the session needs. */
export interface AuthStorage {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
}

export interface AuthState {
  session: AuthSession | null;
  isAuthenticated: boolean;
  /**
   * `true` while signing in or out, and until `restoreSession` has run, so the
   * first paint doesn't show a signed-in user as logged out.
   */
  isLoading: boolean;
  /** Why the last sign-in failed, to show to the user. */
  error: string | null;

  /**
   * Signs in with the session saved by an earlier visit, if there is one. A
   * user who is already signed in stays signed in.
   */
  restoreSession: () => void;
  /** @throws AuthServiceError when the backend rejects the key */
  login: (apiKey: string, apiSecret: string) => Promise<void>;
  logout: () => Promise<void>;
  clearError: () => void;
}

interface AuthStoreOptions {
  /** The backend's URL, such as `https://api.example.com`. */
  baseUrl: string;
  /**
   * Returns where to save the session: `() => localStorage` on the web. When it
   * throws, as in a browser that blocks storage, sign-in still works but lasts
   * only until the page is closed.
   */
  getStorage: () => AuthStorage;
}

/**
 * React reads the store with Zustand's `useStore`, other code with
 * `getState()`. The session is saved under the key `kraken_auth_session` as
 * `{"token":"…","createdAt":1795168800000}`.
 */
export function createAuthStore({ baseUrl, getStorage }: AuthStoreOptions) {
  function removeSavedSession(): void {
    try {
      getStorage().removeItem(AUTH_STORAGE_KEY);
    } catch (error) {
      log.error('Failed to remove session from storage:', error);
    }
  }

  function loadSession(): AuthSession | null {
    try {
      const stored = getStorage().getItem(AUTH_STORAGE_KEY);
      if (!stored) return null;

      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- fromJSON rejects a session without a token
      const data = JSON.parse(stored) as { token: string; createdAt: number };
      const session = AuthSession.fromJSON(data);
      if (session?.isExpired()) {
        removeSavedSession();
        return null;
      }
      return session;
    } catch (error) {
      log.error('Failed to load session from storage:', error);
      removeSavedSession();
      return null;
    }
  }

  function saveSession(session: AuthSession): void {
    try {
      getStorage().setItem(AUTH_STORAGE_KEY, JSON.stringify(session.toJSON()));
    } catch (error) {
      log.error('Failed to save session to storage:', error);
    }
  }

  return createStore<AuthState>()((set, get) => {
    const setSession = (session: AuthSession | null) => {
      set({
        session,
        isAuthenticated: session?.isAuthenticated() ?? false,
        isLoading: false,
      });
    };

    return {
      session: null,
      isAuthenticated: false,
      isLoading: true,
      error: null,

      restoreSession: () => {
        // Blocked storage has no session to load, so the current one must stay
        setSession(get().session ?? loadSession());
      },

      login: async (apiKey, apiSecret) => {
        set({ isLoading: true, error: null });
        try {
          const { token } = await authApi.login(baseUrl, { apiKey, apiSecret });
          const session = new AuthSession(token);
          saveSession(session);
          setSession(session);
        } catch (error) {
          setSession(null);
          set({
            error:
              error instanceof authApi.AuthServiceError
                ? error.message
                : 'Failed to login. Please try again.',
          });
          throw error;
        }
      },

      logout: async () => {
        set({ isLoading: true, error: null });
        // The next sign-in must not reuse this one's WebSocket token
        resetWsToken();
        try {
          await authApi.logout();
        } catch (error) {
          log.error('Logout failed:', error);
        }
        removeSavedSession();
        setSession(null);
      },

      clearError: () => {
        set({ error: null });
      },
    };
  });
}

/** @deprecated Read `isAuthenticated` from the store's state. */
export function isAuthenticated(store: StoreApi<AuthState>): boolean {
  return store.getState().isAuthenticated;
}

/** @deprecated Read `session` from the store's state and use its `token`. */
export function getAuthToken(store: StoreApi<AuthState>): string | null {
  return store.getState().session?.token ?? null;
}

/** @deprecated Read `session` from the store's state: `getAuthHeader()`. */
export function getAuthHeader(store: StoreApi<AuthState>): string | null {
  return store.getState().session?.getAuthHeader() ?? null;
}
