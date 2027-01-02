/**
 * Shared helper for the E2E tests of the History page: finds its figures and
 * table rows, and jumps to a time.
 */

import type { Locator, Page } from '@playwright/test';

export class HistoryPage {
  readonly page: Page;
  readonly root: Locator;
  /** The row of the first trade at the time that was jumped to. */
  readonly highlightedRow: Locator;

  constructor(page: Page) {
    this.page = page;
    this.root = page.getByTestId('history-page');
    this.highlightedRow = this.root.locator('tr:has([aria-current])');
  }

  /** The number above the table under a label, such as `2,880`. */
  figure(label: 'Loaded' | 'Total'): Locator {
    return this.root
      .getByText(label, { exact: true })
      .locator('xpath=following-sibling::dd');
  }

  /** The table row with a number in its `#` column. */
  row(number: number): Locator {
    return this.root.locator('tr').filter({
      has: this.page.getByRole('cell', { name: String(number), exact: true }),
    });
  }

  /** Tells whether a row is inside the visible part of the table. */
  async isOnScreen(row: Locator): Promise<boolean> {
    const [table, box] = await Promise.all([
      this.root.getByTestId('virtuoso-scroller').boundingBox(),
      row.boundingBox(),
    ]);
    if (!table || !box) return false;
    return box.y >= table.y && box.y + box.height <= table.y + table.height;
  }

  /** Jumps to a time in UTC, such as `2026-03-02` and `10:00`. */
  async jumpTo(day: string, time: string): Promise<void> {
    await this.root.getByLabel('Jump to (UTC)').fill(day);
    await this.root.getByLabel('Jump to time (UTC)').fill(time);
    await this.root.getByRole('button', { name: 'Jump' }).click();
  }
}
