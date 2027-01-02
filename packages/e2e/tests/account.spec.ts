import { expect, test } from '../fixtures/app-target';
import { AppPage } from '../pages/app.page';

test('shows balances, orders and trades after signing in, and hides them after signing out', async ({
  page,
}) => {
  const app = new AppPage(page);
  await page.goto('/BTC-USD');
  const signedOut = page.getByText('Please login to view your account');
  await expect(signedOut).toBeVisible();

  await app.signIn();
  const balances = page.getByRole('tabpanel', { name: 'Balances' });
  await expect(balances).toContainText('BTC');
  await expect(balances).toContainText('25,000');
  await page.getByRole('tab', { name: 'Open orders' }).click();
  await expect(
    page.getByRole('tabpanel', { name: 'Open orders' }),
  ).toContainText('55,000');
  await page.getByRole('tab', { name: 'Trades' }).click();
  const trades = page.getByRole('tabpanel', { name: 'Trades' });
  await expect(trades).toContainText('3,100');

  await page.getByTitle('Connected to Kraken').click();
  await page.getByRole('button', { name: 'Disconnect', exact: true }).click();
  await expect(signedOut).toBeVisible();
  await expect(trades).toBeHidden();
});
