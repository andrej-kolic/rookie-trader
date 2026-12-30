import { defer, type Observable, share } from 'rxjs';
import * as authApi from './auth-api';

/** What a private stream needs to connect for the signed-in user. */
export interface AccountAuth {
  /** The backend's URL, which issues the WebSocket token. */
  baseUrl: string;
  /** Returns the current session's token, or `null` when signed out. */
  getAuthToken: () => string | null;
}

/**
 * WebSocket token fetch shared by private subscriptions (module-level
 * singleton). Initialized lazily on first private subscription
 *
 * Assumption: Single user session per app instance (consistent with app
 * architecture). The first call to any private subscription establishes the
 * token provider, its `baseUrl` included
 */
let wsTokenShared$: Observable<string> | null = null;

/**
 * Forget the token provider
 * Called on logout so the next login's subscriptions set it up again
 */
export function resetWsToken(): void {
  wsTokenShared$ = null;
}

/**
 * WebSocket token for private subscriptions. Subscriptions connecting at the
 * same time share one fetch; every later (re)connect fetches a fresh token,
 * because Kraken only accepts a token within 15 minutes of issuing it.
 */
export function sharedWsToken({
  baseUrl,
  getAuthToken,
}: AccountAuth): Observable<string> {
  // The first private subscription establishes the token provider
  wsTokenShared$ ??= defer(() => {
    const authToken = getAuthToken();

    if (!authToken) {
      throw new Error('Not authenticated. Please login first.');
    }

    return authApi.getWsToken(baseUrl, authToken);
  }).pipe(
    share({
      resetOnRefCountZero: false, // Keep an in-flight fetch for late joiners
      resetOnError: true, // Refetch after a failed fetch
      resetOnComplete: true, // Refetch on the next connect once a token is delivered
    }),
  );
  return wsTokenShared$;
}
