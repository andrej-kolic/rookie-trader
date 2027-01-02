/**
 * The backend's URL, passed to every `@repo/core` function that signs in or
 * loads past trades. With "mock" it is `/api` on the app's own address, which
 * the fake backend answers (`app/optional-features.ts`).
 */
export const apiBaseUrl =
  import.meta.env.APP_REACT_KRAKEN_PROXY_URL === 'mock'
    ? '/api'
    : import.meta.env.APP_REACT_KRAKEN_PROXY_URL;
