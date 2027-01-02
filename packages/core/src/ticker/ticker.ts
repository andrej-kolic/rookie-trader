/** The price and the last 24 hours of trading of one market. */
export interface Ticker {
  /** `BTC/USD` */
  readonly symbol: string;
  /** The price of the last trade. */
  readonly last: number;
  /** The highest price a buyer offers, and how much they want to buy. */
  readonly bid: number;
  readonly bidQty: number;
  /** The lowest price a seller asks, and how much they want to sell. */
  readonly ask: number;
  readonly askQty: number;
  readonly high24h: number;
  readonly low24h: number;
  /** In the base currency. */
  readonly volume24h: number;
  /** The average price of the last 24 hours, weighted by volume. */
  readonly vwap: number;
  /** The change of the price in 24 hours, in the quote currency. */
  readonly change24h: number;
  /** The change of the price in 24 hours: 2.27 is 2.27%. */
  readonly changePct24h: number;
  /** When the message arrived, in milliseconds since 1970. */
  readonly timestamp: number;
}

/** Tells whether the price is higher than 24 hours ago. */
export const isPriceRising = (ticker: Ticker) => ticker.changePct24h > 0;

/** Formats the change of the price in 24 hours: `+2.34%` or `-1.23%`. */
export function formatChangePct(ticker: Ticker) {
  const sign = ticker.changePct24h >= 0 ? '+' : '';
  return `${sign}${ticker.changePct24h.toFixed(2)}%`;
}

/**
 * Returns the difference between the best ask and the best bid.
 *
 * @unused The spread on screen comes from the order book.
 */
export const getSpread = (ticker: Ticker) => ticker.ask - ticker.bid;

/**
 * Returns the price halfway between the best bid and the best ask.
 *
 * @unused No client shows it yet.
 */
export const getMidPrice = (ticker: Ticker) => (ticker.bid + ticker.ask) / 2;

/**
 * Returns the spread in percent of the mid price, or 0 without a price.
 *
 * @unused The spread on screen comes from the order book.
 */
export function getSpreadPercentage(ticker: Ticker) {
  const midPrice = getMidPrice(ticker);
  return midPrice === 0 ? 0 : (getSpread(ticker) / midPrice) * 100;
}

/**
 * Tells whether the price is lower than 24 hours ago.
 *
 * @unused Clients only ask whether the price is rising.
 */
export const isPriceFalling = (ticker: Ticker) => ticker.changePct24h < 0;

/**
 * Tells whether the price is at most 5% below the highest of 24 hours.
 *
 * @unused No client shows it yet.
 */
export const isNearHigh = (ticker: Ticker) =>
  ticker.last >= ticker.high24h * 0.95;

/**
 * Tells whether the price is at most 5% above the lowest of 24 hours.
 *
 * @unused No client shows it yet.
 */
export const isNearLow = (ticker: Ticker) =>
  ticker.last <= ticker.low24h * 1.05;
