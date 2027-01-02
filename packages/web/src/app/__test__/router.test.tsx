import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { publish } from '../../../test/fake-kraken';
import { tradingStore } from '../../stores/trading';
import { renderAt } from './render-at';

vi.mock('ts-kraken', () => import('../../../test/fake-kraken'));
// jsdom has no canvas to draw the chart on.
vi.mock('@repo/ui', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@repo/ui')>()),
  PriceChart: () => null,
}));

/** Sends the list of pairs, as Kraken does right after the page connects. */
const publishPairs = () =>
  publish('instrument', {
    type: 'snapshot',
    data: {
      pairs: ['BTC/USD', 'ETH/USD', 'ADA/USD'].map((symbol) => ({
        symbol,
        base: symbol.slice(0, 3),
        quote: 'USD',
        status: 'online',
      })),
    },
  });

const selectedPair = () => tradingStore.getState().selectedPair?.symbol;
const link = (name: string) => screen.getByRole('link', { name });

beforeEach(() => {
  tradingStore.setState({ selectedPair: null });
  sessionStorage.clear();
});

describe('addresses', () => {
  it.each([
    ['/', '/BTC-USD'],
    ['/?pair=ETH/USD', '/ETH-USD'],
    ['/?pair=ETH%2FUSD', '/ETH-USD'],
    ['/?pair=nonsense', '/BTC-USD'],
    ['/#/', '/BTC-USD'],
    ['/#/history', '/history'],
    ['/?pair=ETH/USD#/history', '/history?market=ETH/USD'],
    [
      '/?pair=ETH/USD#/history?market=BTC/USD&from=2026-03-01&to=2026-03-31&at=2026-03-15T14:00',
      '/history?market=BTC/USD&from=2026-03-01&to=2026-03-31&at=2026-03-15T14:00',
    ],
  ])('redirects %s to %s, without a step in the history', async (old, now) => {
    const router = renderAt(old);

    await waitFor(() => {
      expect(router.history.location.href).toBe(now);
    });
    expect(router.history.length).toBe(1);
  });

  it.each(['/nopage', '/no/such/page'])(
    'showsNotFoundUnderTheHeader_whenOpening: %s',
    async (address) => {
      renderAt(address);

      expect(
        await screen.findByRole('heading', { name: 'Page not found' }),
      ).toBeInTheDocument();
      expect(screen.getByRole('navigation')).toBeInTheDocument();
    },
  );
});

describe('selected pair', () => {
  it('selectsPairFromAddress_onceThePairsArrive', async () => {
    renderAt('/ETH-USD');

    await publishPairs();

    expect(selectedPair()).toBe('ETH/USD');
  });

  it('replacesAddressWithBtcUsd_whenPairDoesNotExist', async () => {
    const router = renderAt('/NOPE-USD');

    await publishPairs();

    await waitFor(() => {
      expect(selectedPair()).toBe('BTC/USD');
    });
    expect(router.history.location.href).toBe('/BTC-USD');
    expect(router.history.length).toBe(1);
  });

  it('selectsPreviousPair_whenGoingBack', async () => {
    const router = renderAt('/ETH-USD');
    await publishPairs();
    await router.navigate({ to: '/$pair', params: { pair: 'ADA/USD' } });
    await waitFor(() => {
      expect(selectedPair()).toBe('ADA/USD');
    });

    router.history.back();

    await waitFor(() => {
      expect(selectedPair()).toBe('ETH/USD');
    });
  });
});

describe('last pair, after a reload', () => {
  /** Opens ETH/USD, then empties the store, as a reload does. */
  async function openEthAndReload() {
    renderAt('/ETH-USD');
    await publishPairs();
    cleanup();
    tradingStore.setState({ selectedPair: null });
  }

  it('isWhereTheTradeLinkOfHistoryLeads', async () => {
    await openEthAndReload();

    renderAt('/history?market=BTC/USD');

    await screen.findByLabelText('Market');
    expect(link('Trade')).toHaveAttribute('href', '/ETH-USD');
  });

  it('isWhereTheStartAddressLeads', async () => {
    await openEthAndReload();

    const router = renderAt('/');

    await waitFor(() => {
      expect(router.history.location.href).toBe('/ETH-USD');
    });
  });

  it('isBtcUsd_whenTheBrowserBlocksStorage', async () => {
    const blocked = () => {
      throw new DOMException('blocked', 'SecurityError');
    };
    const setItem = vi
      .spyOn(Storage.prototype, 'setItem')
      .mockImplementation((key) => {
        if (key === 'rookie-trader-last-pair') blocked();
      });
    const getItem = vi
      .spyOn(Storage.prototype, 'getItem')
      .mockImplementation((key) =>
        key === 'rookie-trader-last-pair' ? blocked() : null,
      );
    await openEthAndReload();

    renderAt('/history');

    await screen.findByLabelText('Market');
    expect(link('Trade')).toHaveAttribute('href', '/BTC-USD');
    setItem.mockRestore();
    getItem.mockRestore();
  });
});

describe('page links', () => {
  it('carryThePairToHistoryAndBack', async () => {
    const router = renderAt('/ETH-USD');
    await publishPairs();
    expect(link('Trade')).toHaveAttribute('aria-current', 'page');
    expect(link('History')).not.toHaveAttribute('aria-current');

    fireEvent.click(link('History'));

    await screen.findByLabelText('Market');
    expect(router.history.location.href).toBe('/history?market=ETH/USD');
    expect(link('History')).toHaveAttribute('aria-current', 'page');
    expect(link('Trade')).not.toHaveAttribute('aria-current');
    expect(link('Trade')).toHaveAttribute('href', '/ETH-USD');
  });

  it('leaveOutThePair_whenItsTradesAreNotStored', async () => {
    renderAt('/ADA-USD');

    await publishPairs();

    expect(link('History')).toHaveAttribute('href', '/history');
  });
});
