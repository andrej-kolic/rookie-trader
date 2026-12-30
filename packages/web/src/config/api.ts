import { getEnvironmentVariables } from './environment';

/**
 * The backend's URL, passed to every `@repo/core` function that signs in or
 * loads past trades.
 */
export const apiBaseUrl = getEnvironmentVariables().APP_REACT_KRAKEN_PROXY_URL;
