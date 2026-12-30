import { renderHook } from '@testing-library/react';
import type { TradingPair } from '@repo/core';
import { tradingStore } from '../../../../../stores/trading';
import { useTradingPairUrlSync } from '../use-trading-pair-url-sync';

vi.mock('ts-kraken', () => import('../../../../../../test/fake-kraken'));

const createPair = (base: string, quote: string): TradingPair => ({
  symbol: `${base}/${quote}`,
  base,
  quote,
  status: 'online',
  qtyMin: 0.00005,
  costMin: 0.5,
  qtyIncrement: 0.00000001,
  priceIncrement: 0.1,
  qtyPrecision: 8,
  pricePrecision: 1,
  costPrecision: 5,
  marginable: true,
});

const PAIRS = new Map(
  [createPair('BTC', 'USD'), createPair('ETH', 'USD')].map((pair) => [
    pair.symbol,
    pair,
  ]),
);
const getPairById = (id: string) => PAIRS.get(id) ?? null;

function renderSync(url: string) {
  window.history.replaceState(null, '', url);
  renderHook(() => {
    useTradingPairUrlSync({
      loading: false,
      pairsCount: PAIRS.size,
      getPairById,
    });
  });
}

const selectedId = () => tradingStore.getState().selectedPair?.symbol;
const urlPair = () => new URLSearchParams(window.location.search).get('pair');

describe('useTradingPairUrlSync', () => {
  beforeEach(() => {
    tradingStore.setState({ selectedPair: null });
  });

  it('selectsBtcUsd_whenUrlHasNoPair', () => {
    const historyLength = window.history.length;

    renderSync('/');

    expect(selectedId()).toBe('BTC/USD');
    expect(urlPair()).toBe('BTC/USD');
    expect(window.history.length).toBe(historyLength);
  });

  it('selectsUrlPair_whenUrlPairExists', () => {
    const historyLength = window.history.length;

    renderSync('/?pair=ETH%2FUSD');

    expect(selectedId()).toBe('ETH/USD');
    expect(urlPair()).toBe('ETH/USD');
    expect(window.history.length).toBe(historyLength);
  });

  it('selectsBtcUsd_whenUrlPairIsUnknown', () => {
    renderSync('/?pair=NOPE%2FUSD');

    expect(selectedId()).toBe('BTC/USD');
    expect(urlPair()).toBe('BTC/USD');
  });

  it('keepsHistoryAddress_whenGoingBackToItFromTrade', () => {
    renderSync('/');

    window.history.replaceState(null, '', '/#/history?market=ETH/USD');
    window.dispatchEvent(new PopStateEvent('popstate'));

    expect(window.location.hash).toBe('#/history?market=ETH/USD');
  });
});
