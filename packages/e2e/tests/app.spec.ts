import { expect, test } from '../fixtures/app-target';
import { AppPage } from '../pages/app.page';
import { HistoryPage } from '../pages/history.page';

// @smoke: CI runs only this test on the dev servers.
test(
  'shows market data on Trade and trades on History with no console errors',
  { tag: '@smoke' },
  async ({ page }) => {
    const app = new AppPage(page);
    const consoleErrors = app.trackConsoleErrors();

    await page.goto('/');
    // The fake BTC/USD price stays within 3% of 60,000.
    await expect(app.lastPrice).toHaveText(/^(5[89]|6[01])\d{3}\./);
    await expect(app.bookLevels).not.toHaveCount(0);
    await expect(app.chart).toBeVisible();
    await expect(page).toHaveURL('/BTC-USD');

    // Opened by its address, as a reload does.
    await page.goto('/history');
    await expect(new HistoryPage(page).row(1)).toBeVisible();

    expect(consoleErrors).toEqual([]);
  },
);

test('shows the data of the market picked from the list, at its own address', async ({
  page,
}) => {
  const app = new AppPage(page);
  await page.goto('/BTC-USD');
  await expect(app.lastPrice).toHaveText(/^(5[89]|6[01])\d{3}\./);

  await app.pickMarket('ETH/USD');

  await expect(page).toHaveURL('/ETH-USD');
  await expect(app.lastPrice).toHaveText(/^(29|30)\d{2}\./);
  await expect(app.bookLevels.first()).toContainText(/(29|30)\d{2}\./);
});

for (const [old, current] of [
  ['/?pair=ETH/USD', '/ETH-USD'],
  ['/#/history', '/history'],
] as const) {
  test(`opens ${current} from the old link ${old}`, async ({ page }) => {
    await page.goto(old);

    await expect(page).toHaveURL(current);
  });
}

test('shows the error screen when a page file is missing, and the page on Try again', async ({
  page,
}) => {
  const app = new AppPage(page);
  await page.goto('/BTC-USD');
  await expect(app.lastPrice).toBeVisible();
  // As after a deploy that deleted the file of the History page.
  const files = '**/*.js';
  await page.route(files, (route) => route.fulfill({ status: 404 }));

  await app.openFromMenu('History');
  await expect(app.routeError).toContainText('Something went wrong');

  await page.unroute(files);
  await app.tryAgain();
  await expect(app.historyPage).toBeVisible();
  await expect(app.routeError).toBeHidden();
});
