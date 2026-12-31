import { act, fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  clearRequests,
  countRequests,
  getRequest,
} from '../../../../test/fake-trade-server';
import { renderAt } from '../../../app/__test__/render-at';

vi.mock('ts-kraken', () => import('../../../../test/fake-kraken'));

// The file of the Trade page arrives only when a test calls `arrive`, as on a
// slow connection.
const tradeFile = vi.hoisted(() => {
  let arrive = () => {};
  const arrived = new Promise<void>((resolve) => {
    arrive = resolve;
  });
  return { arrived, arrive };
});
vi.mock('../../trade', async () => {
  await tradeFile.arrived;
  return { TradePage: () => <p>Trade page</p> };
});

beforeEach(clearRequests);

let router: ReturnType<typeof renderAt>;

const address = () => router.history.location.href;

/** Opens an address, and waits for the file that holds the page. */
async function openPage(url: string) {
  router = renderAt(url);
  await screen.findByLabelText('Market');
}

/** Changes the address, and waits until the page shows the new one. */
async function addressChange(change: () => unknown) {
  await act(async () => {
    const changed = new Promise<void>((resolve) => {
      const stop = router.subscribe('onRendered', () => {
        stop();
        resolve();
      });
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

const jumpFields = () =>
  `${field('Jump to (UTC)').value}T${field('Jump to time (UTC)').value}`;
const setJumpTime = (day: string, time: string) => {
  setDay('Jump to (UTC)', day);
  fireEvent.change(field('Jump to time (UTC)'), { target: { value: time } });
};

const MARCH = '/history?market=ETH/USD&from=2026-03-01&to=2026-03-31';

describe('History page', () => {
  it('showsAllStoredDaysOfBtcUsd_whenAddressHasNoFilter', async () => {
    await openPage('/history');

    expect(shownFilter()).toEqual(['BTC/USD', '2026-01-01', '2026-09-30']);
  });

  it('opensAtNoonOnLastDay_whenAddressHasNoFilter', async () => {
    await openPage('/history');

    expect(jumpFields()).toBe('2026-09-30T12:00');
    expect(getRequest(0).query.from).toBe('2026-09-30T12:00:00Z');
    expect(getRequest(1).query.before?.time).toBe('2026-09-30T12:00:00Z');
  });

  it('startsWithThePeriod_andSuggestsNoonOnLastDay_whenAddressHasNoTime', async () => {
    await openPage(MARCH);

    expect(jumpFields()).toBe('2026-03-31T12:00');
    expect(countRequests()).toBe(1);
    expect(getRequest(0).query.from).toBe('2026-03-01');
  });

  it('startsAgain_whenJumpingToTheTimeThePageOpenedAt', async () => {
    await openPage('/history');

    await userEvent.click(screen.getByRole('button', { name: 'Jump' }));

    expect(countRequests()).toBe(4);
  });

  it.each([
    ['suggestion is outside', false, '2026-03-15T12:00'],
    ['typed time is inside', true, '2026-03-10T09:00'],
  ])('jumpField_whenLastDayChanges_and: %s', async (_name, typed, shown) => {
    await openPage(MARCH);
    if (typed) setJumpTime('2026-03-10', '09:00');

    await addressChange(() => setDay('To (UTC)', '2026-03-15'));

    expect(jumpFields()).toBe(shown);
  });

  it('showsMarketAndPeriodFromAddress', async () => {
    await openPage(MARCH);

    expect(shownFilter()).toEqual(['ETH/USD', '2026-03-01', '2026-03-31']);
  });

  it.each([
    ['day does not exist', 'from=2026-02-30&to=2026-03-31'],
    ['day has no stored trades', 'from=2025-12-31&to=2026-03-31'],
    ['first day is after last day', 'from=2026-04-01&to=2026-03-31'],
  ])('showsDefaultPeriod_whenAddress: %s', async (_reason, period) => {
    await openPage(`/history?market=NOPE/USD&${period}`);

    expect(shownFilter()).toEqual(['BTC/USD', '2026-01-01', '2026-09-30']);
  });

  it('writesMarketToAddress_andKeepsPeriod', async () => {
    await openPage(MARCH);

    await addressChange(() =>
      userEvent.selectOptions(field('Market'), 'SOL/USD'),
    );

    expect(address()).toBe(
      '/history?market=SOL/USD&from=2026-03-01&to=2026-03-31',
    );
  });

  it('keepsAddressAndExplains_whenFirstDayIsAfterLastDay', async () => {
    await openPage(MARCH);

    setDay('From (UTC)', '2026-04-10');

    expect(screen.getByRole('alert').textContent).toMatch(/must not be after/);
    expect(field('From (UTC)').value).toBe('2026-04-10');
    expect(address()).toBe(MARCH);
  });

  it('appliesBothDays_whenLastDayIsFixed', async () => {
    await openPage(MARCH);
    setDay('From (UTC)', '2026-04-10');

    await addressChange(() => setDay('To (UTC)', '2026-04-20'));

    expect(screen.queryByRole('alert')).toBeNull();
    expect(address()).toBe(
      '/history?market=ETH/USD&from=2026-04-10&to=2026-04-20',
    );
  });

  it('keepsJump_whenHalfTypedDayExcludesIt', async () => {
    await openPage(`${MARCH}&at=2026-03-15T14:00`);

    // Typing 20 is reported as day 2 first, and then as day 20.
    setDay('To (UTC)', '2026-03-02');
    expect(address()).toBe(`${MARCH}&at=2026-03-15T14:00`);
    await addressChange(() => setDay('To (UTC)', '2026-03-20'));

    expect(address()).toBe(
      '/history?market=ETH/USD&from=2026-03-01&to=2026-03-20&at=2026-03-15T14:00',
    );
  });

  it('keepsTypedJumpTime_whenNewPeriodAppliesWhileTyping', async () => {
    await openPage(MARCH);

    await addressChange(() => {
      setDay('To (UTC)', '2026-03-15');
      setJumpTime('2026-03-20', '09:00');
    });

    expect(jumpFields()).toBe('2026-03-20T09:00');
  });

  it('jumpsInTheNewPeriod_whenPressedRightAfterChangingIt', async () => {
    await openPage(MARCH);

    await addressChange(() => {
      setDay('To (UTC)', '2026-04-20');
      setJumpTime('2026-04-10', '09:00');
      return userEvent.click(screen.getByRole('button', { name: 'Jump' }));
    });

    expect(address()).toBe(
      '/history?market=ETH/USD&from=2026-03-01&to=2026-04-20&at=2026-04-10T09:00',
    );
  });

  it('opensTrade_whenClickedRightAfterChangingADay', async () => {
    await openPage(MARCH);
    setDay('To (UTC)', '2026-03-15');

    await userEvent.click(screen.getByRole('link', { name: 'Trade' }));
    // The new day would be applied after 500 ms, while Trade is still loading.
    await act(() => new Promise((resolve) => setTimeout(resolve, 600)));
    tradeFile.arrive();

    expect(await screen.findByText('Trade page')).toBeTruthy();
    expect(address()).toBe('/BTC-USD');
  });

  it('restoresPreviousPeriod_whenGoingBack', async () => {
    await openPage(MARCH);
    await addressChange(() => setDay('To (UTC)', '2026-03-15'));

    await addressChange(() => {
      router.history.back();
    });

    expect(shownFilter()).toEqual(['ETH/USD', '2026-03-01', '2026-03-31']);
  });

  it('writesJumpTimeToAddress_andRemovesItWhenCleared', async () => {
    await openPage(MARCH);
    const jump = () =>
      userEvent.click(screen.getByRole('button', { name: 'Jump' }));

    setJumpTime('2026-03-15', '14:00');
    await addressChange(jump);
    expect(address()).toBe(`${MARCH}&at=2026-03-15T14:00`);

    setDay('Jump to (UTC)', '');
    await addressChange(jump);
    expect(address()).toBe(MARCH);
  });

  it.each([
    ['still in the period', '2026-03-10', '&at=2026-03-15T14:00'],
    ['outside the period', '2026-03-20', ''],
  ])('whenFirstDayChanges_andJumpTimeIs: %s', async (_name, from, at) => {
    await openPage(`${MARCH}&at=2026-03-15T14:00`);

    await addressChange(() => setDay('From (UTC)', from));

    expect(address()).toBe(
      `/history?market=ETH/USD&from=${from}&to=2026-03-31${at}`,
    );
  });

  it.each(['2026-04-01T00:00', '2026-03-15T24:00', '2026-03-15'])(
    'ignoresInvalidJumpTimeInAddress: %s',
    async (at) => {
      await openPage(`${MARCH}&at=${at}`);

      expect(jumpFields()).toBe('2026-03-31T12:00');
      expect(getRequest(0).query.from).toBe('2026-03-01');
    },
  );
});
