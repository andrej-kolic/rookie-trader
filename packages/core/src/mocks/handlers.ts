/**
 * MSW handlers for everything the app talks to, with no browser or Node code.
 * The app's own mock (`./msw-browser.ts`) and the E2E tests share them.
 */

import { createBackendHandlers } from './backend';
import { createKrakenHandlers } from './kraken';

export { createTicker, krakenPublic } from './kraken';

/**
 * Creates a fake Kraken, and a fake backend at `baseUrl`. Use the same
 * `baseUrl` as the functions that call the backend.
 */
export function createHandlers(baseUrl: string) {
  return [...createBackendHandlers(baseUrl), ...createKrakenHandlers()];
}
