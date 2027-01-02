/**
 * This file says which backend the tested app uses: a URL, or `mock` for the
 * fake backend and fake Kraken built into the app.
 */

import { BUILD_ENV } from './build-env';

/**
 * The backend the tested app was built with: `APP_REACT_KRAKEN_PROXY_URL` from
 * the shell, else from web's `.env.profile`, as the build gets it
 * (docs/template/build-profiles.md).
 * If you test an app that is already running (`TARGET_URL`), set it in the
 * shell to the value that app was built with.
 */
export const API_URL = (BUILD_ENV.APP_REACT_KRAKEN_PROXY_URL ?? '').replace(
  /\/+$/,
  '',
);

// An empty address would make the fake backend answer requests for the app's
// own files too, and the tests fail with errors that don't name the cause.
if (!API_URL) {
  throw new Error(
    'APP_REACT_KRAKEN_PROXY_URL is empty: set it in packages/web/.env.profile, or in the shell to the value a running app (TARGET_URL) was built with.',
  );
}

/**
 * True when the app uses the fakes built into it. The tests then don't add
 * their own.
 */
export const IN_APP_MOCK = API_URL === 'mock';
