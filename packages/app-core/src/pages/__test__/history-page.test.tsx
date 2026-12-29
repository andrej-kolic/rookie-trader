import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HistoryPage } from '../HistoryPage';

// The trades come from the server, which never answers here
jest.mock('../../api/trade-history-api', () => ({
  streamTrades: () => ({
    [Symbol.asyncIterator]: () => ({
      next: () => new Promise(() => undefined),
    }),
  }),
}));

function openPage(url: string) {
  window.history.replaceState(null, '', url);
  render(<HistoryPage />);
}

/** The browser reports an address change a moment after it happens. */
async function addressChange(change: () => unknown) {
  await act(async () => {
    const changed = new Promise((resolve) => {
      window.addEventListener('hashchange', resolve, { once: true });
    });
    await change();
    await changed;
  });
}

const field = (label: string) =>
  screen.getByLabelText<HTMLInputElement | HTMLSelectElement>(label);
const shownFilter = () => [
  field('Market').value,
  field('From (UTC)').value,
  field('To (UTC)').value,
];
const setDay = (label: string, day: string) =>
  fireEvent.change(field(label), { target: { value: day } });

const MARCH = '/#/history?market=ETH/USD&from=2026-03-01&to=2026-03-31';

describe('History page', () => {
  it('showsLastStoredMonthOfBtcUsd_whenAddressHasNoFilter', () => {
    openPage('/#/history');

    expect(shownFilter()).toEqual(['BTC/USD', '2026-09-01', '2026-09-30']);
  });

  it('showsMarketAndPeriodFromAddress', () => {
    openPage(MARCH);

    expect(shownFilter()).toEqual(['ETH/USD', '2026-03-01', '2026-03-31']);
  });

  it.each([
    ['day does not exist', 'from=2026-02-30&to=2026-03-31'],
    ['day has no stored trades', 'from=2025-12-31&to=2026-03-31'],
    ['first day is after last day', 'from=2026-04-01&to=2026-03-31'],
  ])('showsDefaultPeriod_whenAddress: %s', (_reason, period) => {
    openPage(`/#/history?market=NOPE/USD&${period}`);

    expect(shownFilter()).toEqual(['BTC/USD', '2026-09-01', '2026-09-30']);
  });

  it('writesMarketToAddress_andKeepsPeriodAndTradePair', async () => {
    openPage(MARCH.replace('/#', '/?pair=SOL/USD#'));

    await addressChange(() =>
      userEvent.selectOptions(field('Market'), 'SOL/USD'),
    );

    expect(window.location.hash).toBe(
      '#/history?market=SOL/USD&from=2026-03-01&to=2026-03-31',
    );
    expect(window.location.search).toBe('?pair=SOL/USD');
  });

  it('keepsAddressAndExplains_whenFirstDayIsAfterLastDay', () => {
    openPage(MARCH);

    setDay('From (UTC)', '2026-04-10');

    expect(screen.getByRole('alert').textContent).toMatch(/must not be after/);
    expect(field('From (UTC)').value).toBe('2026-04-10');
    expect(window.location.hash).toBe(MARCH.slice(1));
  });

  it('appliesBothDays_whenLastDayIsFixed', async () => {
    openPage(MARCH);
    setDay('From (UTC)', '2026-04-10');

    await addressChange(() => setDay('To (UTC)', '2026-04-20'));

    expect(screen.queryByRole('alert')).toBeNull();
    expect(window.location.hash).toBe(
      '#/history?market=ETH/USD&from=2026-04-10&to=2026-04-20',
    );
  });

  it('restoresPreviousPeriod_whenGoingBack', async () => {
    openPage(MARCH);
    await addressChange(() => setDay('To (UTC)', '2026-03-15'));

    await addressChange(() => {
      window.history.back();
    });

    expect(shownFilter()).toEqual(['ETH/USD', '2026-03-01', '2026-03-31']);
  });

  it('writesJumpTimeToAddress_andRemovesItWhenCleared', async () => {
    openPage(MARCH);
    const jump = () =>
      userEvent.click(screen.getByRole('button', { name: 'Jump' }));

    setDay('Jump to (UTC)', '2026-03-15T14:00');
    await addressChange(jump);
    expect(window.location.hash).toBe(`${MARCH.slice(1)}&at=2026-03-15T14:00`);

    setDay('Jump to (UTC)', '');
    await addressChange(jump);
    expect(window.location.hash).toBe(MARCH.slice(1));
  });

  it.each([
    ['still in the period', '2026-03-10', '&at=2026-03-15T14:00'],
    ['outside the period', '2026-03-20', ''],
  ])('whenFirstDayChanges_andJumpTimeIs: %s', async (_name, from, at) => {
    openPage(`${MARCH}&at=2026-03-15T14:00`);

    await addressChange(() => setDay('From (UTC)', from));

    expect(window.location.hash).toBe(
      `#/history?market=ETH/USD&from=${from}&to=2026-03-31${at}`,
    );
  });

  it.each(['2026-04-01T00:00', '2026-03-15T24:00', '2026-03-15'])(
    'ignoresInvalidJumpTimeInAddress: %s',
    (at) => {
      openPage(`${MARCH}&at=${at}`);

      expect(field('Jump to (UTC)').value).toBe('');
    },
  );
});
