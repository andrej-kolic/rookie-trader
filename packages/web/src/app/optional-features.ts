/**
 * Loads code that only some builds have. Each `if` reads `import.meta.env`
 * directly, because only then do the bundlers leave its `import()` out of the
 * other builds (docs/template/env.md#leave-code-out-of-builds-without-a-value).
 */

import { getLogger } from '@repo/commons';
import type { RootOptions } from 'react-dom/client';
import { apiBaseUrl } from '../config/api';
import { errorReportingHandlers } from '../error-reporting';

const log = getLogger('web:app:optional-features');

/**
 * `createRoot` options that report React's caught, uncaught and recoverable
 * errors to Sentry. Empty on the dev server and in builds without
 * `APP_REACT_SENTRY_DSN`.
 */
export const rootOptions: RootOptions = {};

if (import.meta.env.PROD && import.meta.env.APP_REACT_SENTRY_DSN) {
  Object.assign(
    rootOptions,
    errorReportingHandlers(import('../error-reporting/sentry')),
  );
}

// The apps import this file, so they render only once the fakes answer.
if (import.meta.env.APP_REACT_KRAKEN_PROXY_URL === 'mock') {
  try {
    const { createWorker } = await import('@repo/core/mocks/browser');
    // The worker sees every request the page makes. 'bypass' sends the ones it
    // has no answer for, such as scripts, to the network without a warning.
    await createWorker(apiBaseUrl).start({ onUnhandledFrame: 'bypass' });
  } catch (error) {
    // Without the catch the app would not render at all.
    log.error('The fake backend did not start:', error);
  }
}
