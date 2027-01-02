import { createBook, krakenPublic } from '@repo/core/mocks/handlers';
import { expect, test } from '../fixtures/app-target';
import { AppPage } from '../pages/app.page';

test('shows new orders again after the connection to Kraken drops', async ({
  page,
  network,
}) => {
  const closeConnections: (() => void)[] = [];
  let bookPrice = 1000;
  network.use(
    krakenPublic.addEventListener('connection', ({ client }) => {
      closeConnections.push(() => {
        client.close();
      });
      client.addEventListener('message', ({ data }) => {
        if (typeof data !== 'string') return;
        if (!data.includes('"book"') || !data.includes('"subscribe"')) return;
        client.send(JSON.stringify(createBook('BTC/USD', bookPrice, 25)));
      });
    }),
  );
  const app = new AppPage(page);
  await page.goto('/BTC-USD');
  await expect(app.bookLevels.first()).toContainText(/^100\d\./);

  bookPrice = 2000;
  closeConnections.forEach((close) => {
    close();
  });

  // The app connects again 3 seconds after the drop.
  await expect(app.bookLevels.first()).toContainText(/^200\d\./, {
    timeout: 10_000,
  });
});
