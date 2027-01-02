import { expect, test } from '../fixtures/app-target';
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
