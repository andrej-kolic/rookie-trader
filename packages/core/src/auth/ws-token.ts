import { defer, type Observable, share } from 'rxjs';
import * as authApi from './auth-api';

/**
 * What a private stream needs to connect for the signed-in user. An app creates
 * one object per account and passes that same object to every stream, because
 * streams share a WebSocket token request only when they get the same object.
 */
export interface AccountAuth {
  /** The backend's URL, which issues the WebSocket token. */
  baseUrl: string;
  /** Returns the current session's token, or `null` when signed out. */
  getAuthToken: () => string | null;
}

/** The shared token request of each account. */
let wsTokens = new WeakMap<AccountAuth, Observable<string>>();

/**
 * Forgets every account's token request. Called on logout, so the next sign-in
 * can't get a token that was requested for the previous one.
 */
export function resetWsToken(): void {
  wsTokens = new WeakMap();
}

/**
 * WebSocket token for an account's private streams. Streams of one account
 * connecting at the same time share one fetch; every later (re)connect fetches
 * a fresh token, because Kraken only accepts a token within 15 minutes of
 * issuing it.
 */
export function sharedWsToken(auth: AccountAuth): Observable<string> {
  const shared = wsTokens.get(auth);
  if (shared) return shared;

  const wsToken$ = defer(() => {
    const authToken = auth.getAuthToken();

    if (!authToken) {
      throw new Error('Not authenticated. Please login first.');
    }

    return authApi.getWsToken(auth.baseUrl, authToken);
  }).pipe(
    share({
      resetOnRefCountZero: false, // Keep an in-flight fetch for late joiners
      resetOnError: true, // Refetch after a failed fetch
      resetOnComplete: true, // Refetch on the next connect once a token is delivered
    }),
  );
  wsTokens.set(auth, wsToken$);
  return wsToken$;
}
