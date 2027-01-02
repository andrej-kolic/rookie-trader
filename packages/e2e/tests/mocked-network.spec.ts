/**
 * This file tests the test setup, not a feature. It tests that:
 * 1. The E2E tests use the fakes of `fixtures/app-target.ts`, not the ones
 *    built into the app.
 * 2. A test fails when the app calls an address that the fakes don't know.
 */

import { expect, test } from '../fixtures/app-target';
import { API_URL } from '../lib/api-url';

test('loads no fakes and starts no service worker on a build without them', async ({
  page,
}) => {
  const mockFiles: string[] = [];
  page.on('request', (request) => {
    if (/msw|mockServiceWorker/i.test(request.url())) {
      mockFiles.push(request.url());
    }
  });

  await page.goto('/');
  await expect(page.getByTestId('trade-page')).toBeVisible();

  expect(mockFiles).toEqual([]);
  expect(
    await page.evaluate(
      async () => (await navigator.serviceWorker.getRegistrations()).length,
    ),
  ).toBe(0);
});

for (const url of [
  `${API_URL}/unknown`,
  `${API_URL}/unknown.json`,
  'https://api.kraken.com/0/public/Time',
]) {
  test.fail(
    `fails on a request to an unknown address: ${url}`,
    async ({ page }) => {
      await page.goto('/');
      // The fetch error is ignored, so that only the unknown address can fail
      // the test.
      await page.evaluate(
        (target) =>
          fetch(target).then(
            () => undefined,
            () => undefined,
          ),
        url,
      );
    },
  );
}

test.fail('fails on a WebSocket to an unknown address', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        const socket = new WebSocket('wss://unknown.test');
        socket.addEventListener('close', () => {
          resolve();
        });
      }),
  );
});
