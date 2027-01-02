/**
 * Shared helper for the E2E tests: finds the header, the error screen and the
 * parts of the Trade page, and does what a test needs there, such as picking a
 * market or signing in.
 */

import type { Locator, Page } from '@playwright/test';

// ts-kraken sets this header on its candle requests; no browser allows it, and
// the request works without it.
const HARMLESS_ERROR = 'Refused to set unsafe header "User-Agent"';

export class AppPage {
  readonly page: Page;
  readonly tradePage: Locator;
  readonly historyPage: Locator;
  readonly routeError: Locator;
  /** The last price in the ticker, such as `60097.10`. */
  readonly lastPrice: Locator;
  /** One line per price in the order book, highest price first. */
  readonly bookLevels: Locator;
  readonly chart: Locator;

  constructor(page: Page) {
    this.page = page;
    this.tradePage = page.getByTestId('trade-page');
    this.historyPage = page.getByTestId('history-page');
    this.routeError = page.getByTestId('route-error');
    this.lastPrice = this.tradePage
      .getByText('Last', { exact: true })
      .locator('xpath=following-sibling::*');
    this.bookLevels = this.tradePage.locator('[data-level]');
    this.chart = this.tradePage.locator('canvas').first();
  }

  trackConsoleErrors(): string[] {
    const errors: string[] = [];
    this.page.on('console', (message) => {
      if (message.type() === 'error' && message.text() !== HARMLESS_ERROR) {
        errors.push(message.text());
      }
    });
    this.page.on('pageerror', (error) => {
      errors.push(error.message);
    });
    return errors;
  }

  async openFromMenu(name: 'Trade' | 'History'): Promise<void> {
    await this.page
      .getByRole('navigation', { name: 'Pages' })
      .getByRole('link', { name })
      .click();
  }

  /** Searches the market list and clicks the market, such as `ETH/USD`. */
  async pickMarket(market: string): Promise<void> {
    await this.tradePage.locator('button[aria-keyshortcuts="/"]').click();
    await this.page.getByPlaceholder('Search').fill(market);
    await this.page
      .getByTestId('virtuoso-item-list')
      .getByText(market, { exact: true })
      .click();
  }

  async signIn(): Promise<void> {
    await this.page.getByTitle('Connect to Kraken').click();
    const dialog = this.page.getByRole('dialog', { name: 'Connect to Kraken' });
    await dialog.getByLabel('API Key').fill('any-key');
    await dialog.getByLabel('API Secret').fill('any-secret');
    await dialog.getByRole('button', { name: 'Connect' }).click();
  }

  async tryAgain(): Promise<void> {
    await this.page.getByRole('button', { name: 'Try again' }).click();
  }

  /**
   * Waits until the browser has recorded the first click or key press, and
   * until code that waits for idle time, as web-vitals does, has seen it.
   * The browser records it only after the next paint, so hiding the page right
   * after a click loses it.
   */
  async waitForFirstInputRecorded(): Promise<void> {
    await this.page.evaluate(
      () =>
        new Promise<void>((resolve) => {
          new PerformanceObserver((_list, observer) => {
            observer.disconnect();
            requestIdleCallback(() => resolve());
          }).observe({ type: 'first-input', buffered: true });
        }),
    );
  }

  /**
   * Acts as if the visitor switched tabs; headless Chromium never hides the
   * page by itself.
   */
  async hide(): Promise<void> {
    await this.page.evaluate(() => {
      Object.defineProperty(document, 'visibilityState', {
        configurable: true,
        get: () => 'hidden',
      });
      document.dispatchEvent(new Event('visibilitychange'));
    });
  }
}
