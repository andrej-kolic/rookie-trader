import type { NetworkFixture } from '@msw/playwright';
import { delay, http } from 'msw';
import { expect, test } from '../fixtures/app-target';
import { API_URL } from '../lib/api-url';
import { HistoryPage } from '../pages/history.page';

// The fake backend has one trade a minute, so two days have 2,880.
const TWO_DAYS = '/history?market=BTC/USD&from=2026-03-01&to=2026-03-02';

test('loads the trades of the period and their total', async ({ page }) => {
  const history = new HistoryPage(page);
  await page.goto(TWO_DAYS);

  await expect(history.figure('Loaded')).toHaveText('2,880');
  await expect(history.figure('Total')).toHaveText('2,880');
  await expect(history.row(1)).toContainText('2026-03-01 00:00:00');
});

test('jumps to a time, with the trades before it above', async ({ page }) => {
  const history = new HistoryPage(page);
  await page.goto('/history?market=BTC/USD&from=2026-03-01&to=2026-03-31');
  await expect(history.row(1)).toBeVisible();

  await history.jumpTo('2026-03-20', '10:00');

  await expect(history.highlightedRow).toContainText('2026-03-20 10:00:00');
  await expect(history.row(0)).toContainText('2026-03-20 09:59:00');
  await expect(page).toHaveURL(/at=2026-03-20T10:00/);
});

// A jump requests the trades before and after the time at once. Until the ones
// before it have all arrived, the table keeps 10,000 rows for them.
const delayEarlierTrades = (network: NetworkFixture, milliseconds: number) => {
  network.use(
    http.get(`${API_URL}/trades`, async ({ request }) => {
      const isEarlier = new URL(request.url).searchParams.has('before');
      if (isEarlier) await delay(milliseconds);
    }),
  );
};

// The table opens and scrolls to the time in the first 150 ms or so.
for (const milliseconds of [0, 60, 120]) {
  test(`opens at the time when only 2,040 trades come before it, and they arrive ${milliseconds} ms later`, async ({
    page,
    network,
  }) => {
    const history = new HistoryPage(page);
    delayEarlierTrades(network, milliseconds);

    await page.goto(`${TWO_DAYS}&at=2026-03-02T10:00`);
    await expect(history.figure('Loaded')).toHaveText('2,880');
    // A wrong scroll comes up to 150 ms after the last trades.
    await page.waitForTimeout(500);

    await expect(history.highlightedRow).toContainText('2026-03-02 10:00:00');
    expect(await history.isOnScreen(history.highlightedRow)).toBe(true);
  });
}

test('keeps the rows in place when the earlier trades arrive after scrolling', async ({
  page,
  network,
}) => {
  const history = new HistoryPage(page);
  delayEarlierTrades(network, 2500);
  await page.goto(`${TWO_DAYS}&at=2026-03-02T10:00`);
  await expect(history.highlightedRow).toBeVisible();
  await page.waitForTimeout(500);

  await history.highlightedRow.hover();
  await page.mouse.wheel(0, 1000);
  const row = history.row(40);
  await expect.poll(() => history.isOnScreen(row)).toBe(true);
  const before = await row.boundingBox();
  await expect(history.figure('Loaded')).toHaveText('2,880');
  await page.waitForTimeout(500);

  const after = await row.boundingBox();
  expect(Math.abs((after?.y ?? 0) - (before?.y ?? 0))).toBeLessThan(2);
});
