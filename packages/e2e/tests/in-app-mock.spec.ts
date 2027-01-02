import { expect, test } from '../fixtures/app-target';
import { AppPage } from '../pages/app.page';
import { HistoryPage } from '../pages/history.page';

// This test checks the fake backend and Kraken built into the app. It runs only
// with `APP_REACT_KRAKEN_PROXY_URL=mock pnpm e2e`.
test(
  'shows market data, trades and the account from the fakes inside the app',
  { tag: '@in-app-mock' },
  async ({ page }) => {
    const app = new AppPage(page);

    await page.goto('/history');
    await expect(new HistoryPage(page).row(1)).toBeVisible();
    await app.openFromMenu('Trade');
    await expect(app.lastPrice).toHaveText(/^(5[89]|6[01])\d{3}\./);
    await expect(app.bookLevels).not.toHaveCount(0);

    await app.signIn();
    await expect(
      page.getByRole('tabpanel', { name: 'Balances' }),
    ).toContainText('25,000');
  },
);
