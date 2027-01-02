/** The markets of the fake Kraken and their average price. */
export const MOCK_MARKETS = {
  'BTC/USD': 60_000,
  'ETH/USD': 3_000,
  'SOL/USD': 150,
  'ADA/USD': 0.5,
} as const;

export const MOCK_SYMBOLS = Object.keys(MOCK_MARKETS);

const HOUR_MS = 3_600_000;

const isMockMarket = (symbol: string): symbol is keyof typeof MOCK_MARKETS =>
  symbol in MOCK_MARKETS;

/** Returns a number with at most 7 digits: 60123.456789 → 60123.46. */
export const roundPrice = (price: number) => Number(price.toPrecision(7));

/**
 * Returns the price of a market at a time. It goes up and down by 3% and is
 * always the same for the same time, so the chart and the trades agree.
 */
export function getMockPrice(symbol: string, time: number): number {
  const average = isMockMarket(symbol) ? MOCK_MARKETS[symbol] : 1;
  const hours = time / HOUR_MS;
  const change = 0.02 * Math.sin(hours / 9) + 0.01 * Math.sin(hours * 1.7);
  return roundPrice(average * (1 + change));
}
