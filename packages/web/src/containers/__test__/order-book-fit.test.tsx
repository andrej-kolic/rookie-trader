import React from 'react';
import { act, render } from '@testing-library/react';
import { OrderBookDisplayContainer } from '../OrderBookDisplayContainer';
import { TradingPair } from '@repo/core';
import { tradingStore } from '../../stores/trading';
import { publish } from '../../../test/fake-kraken';

const levels = (start: number, step: number) =>
  Array.from({ length: 25 }, (_, i) => ({ price: start + i * step, qty: 1 }));

// The order book arrives over the Kraken WebSocket
vi.mock('ts-kraken', () => import('../../../test/fake-kraken'));

async function renderOrderBook() {
  const { container } = render(<OrderBookDisplayContainer />);
  await publish('book BTC/USD', {
    type: 'snapshot',
    data: [
      {
        symbol: 'BTC/USD',
        bids: levels(100, -1),
        asks: levels(101, 1),
        checksum: 0,
        timestamp: '2026-09-28T10:00:00Z',
      },
    ],
  });
  return container;
}

// Layout is the browser's job; jsdom computes none, so stand in for it
const ROW_HEIGHT = 30;
const SPREAD_HEIGHT = 40;
let resize: (height: number) => void = () => undefined;

beforeAll(() => {
  global.ResizeObserver = class {
    constructor(private callback: ResizeObserverCallback) {}
    observe() {
      resize = (height) => {
        this.callback(
          [{ contentRect: { height } } as ResizeObserverEntry],
          this,
        );
      };
    }
    unobserve = vi.fn<() => void>();
    disconnect = vi.fn<() => void>();
  };
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(
    function (this: HTMLElement) {
      if (this.hasAttribute('data-spread')) return SPREAD_HEIGHT;
      if (this.hasAttribute('data-level')) return ROW_HEIGHT;
      return 0;
    },
  );
});

beforeEach(() => {
  tradingStore.setState({
    selectedPair: new TradingPair(
      'BTC/USD',
      'BTC',
      'USD',
      'online',
      0.00005,
      0.5,
      0.00000001,
      0.1,
      8,
      1,
      5,
      true,
    ),
  });
});

function visibleLevels(container: HTMLElement) {
  return container.querySelectorAll('[data-level]').length;
}

describe('OrderBookDisplayContainer row fitting', () => {
  it('showsRowsThatFit_whenPanelIsMeasured', async () => {
    const container = await renderOrderBook();

    // 400px: (400 - 40) / 30 = 12 rows, 6 per side
    act(() => {
      resize(400);
    });

    expect(visibleLevels(container)).toBe(12);
  });

  it('showsFewerRows_whenPanelShrinks', async () => {
    const container = await renderOrderBook();
    act(() => {
      resize(400);
    });

    // 200px: (200 - 40) / 30 = 5 rows, 2 per side
    act(() => {
      resize(200);
    });

    expect(visibleLevels(container)).toBe(4);
  });

  it('capsAtFetchedDepth_whenPanelIsVeryTall', async () => {
    const container = await renderOrderBook();

    act(() => {
      resize(5000);
    });

    expect(visibleLevels(container)).toBe(50);
  });
});
