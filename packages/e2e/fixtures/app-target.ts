/**
 * Every E2E test imports `test` and `expect` from this file, not from
 * Playwright.
 * This file adds two things to each test:
 * 1. `appTarget`: the URL of the app being tested.
 * 2. `network`: a fake backend and a fake Kraken, so that no test needs or
 *    reaches the real ones.
 */

import { defineNetworkFixture, type NetworkFixture } from '@msw/playwright';
import { expect, test as base } from '@playwright/test';
import { createHandlers } from '@repo/core/mocks/handlers';
import type { AppTargets } from '@repo/dev-tools/config/app-port';
import { HttpNetworkFrame, WebSocketNetworkFrame } from 'msw/experimental';
import { API_URL, IN_APP_MOCK } from '../lib/api-url';
import { resolvePreviewAppTarget } from '../lib/resolve-preview-target';

interface AppTargetFixtures {
  /**
   * The preview under test: its URL and port, from `TARGET_URL` or the
   * `BUNDLER` app's `previewPort`.
   */
  appTarget: AppTargets;
  /**
   * The fake backend and Kraken, on in every test. A request or WebSocket to
   * any other address than the app's own is refused, and fails the test.
   * To change one address's reply, call `network.use(...)`.
   */
  network: NetworkFixture;
}

/**
 * Playwright's `test` plus `appTarget` and `network`. Import this in every
 * test, never Playwright's own `test`.
 */
export const test = base.extend<AppTargetFixtures>({
  // Playwright requires object destructuring for fixture dependencies.
  // eslint-disable-next-line no-empty-pattern -- no upstream fixtures
  appTarget: async ({}, use) => {
    await use(resolvePreviewAppTarget());
  },
  network: [
    async ({ context, appTarget }, use) => {
      const appHost = new URL(appTarget.url).host;
      const unknownRequests: string[] = [];
      const refuseUnknown = (url: URL, name: string) => {
        // The app's own files, and the dev server's reload socket.
        if (url.host === appHost) return;
        unknownRequests.push(name);
        throw new Error(`The fakes have no answer for ${name}`);
      };

      const network = defineNetworkFixture({
        context,
        // Without this, the fakes ignore addresses that look like files, such
        // as /trades.json.
        skipAssetRequests: false,
        handlers: IN_APP_MOCK ? [] : createHandlers(API_URL),
        onUnhandledFrame: ({ frame }) => {
          if (frame instanceof HttpNetworkFrame) {
            const { method, url } = frame.data.request;
            refuseUnknown(new URL(url), `${method} ${url}`);
          } else if (frame instanceof WebSocketNetworkFrame) {
            const { url } = frame.data.connection.client;
            refuseUnknown(url, `WebSocket ${url.href}`);
          }
        },
      });
      await network.enable();
      await use(network);
      await network.disable();

      expect(unknownRequests, 'requests the fakes have no answer for').toEqual(
        [],
      );
    },
    { auto: true },
  ],
});

/**
 * Playwright's own `expect`, re-exported so a test imports `test` and `expect`
 * from one place.
 */
export { expect } from '@playwright/test';
