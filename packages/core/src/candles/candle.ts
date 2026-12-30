/** The trades of one period, such as an hour, as one bar of the price chart. */
export interface Candle {
  /** When the period starts, in seconds since 1970, as Kraken sends it. */
  readonly timestamp: number;
  readonly open: number;
  readonly high: number;
  readonly low: number;
  readonly close: number;
  /** The average price, weighted by volume. */
  readonly vwap: number;
  readonly volume: number;
  readonly tradeCount: number;
}

/** Returns the candle as the price chart takes it, with `time` in seconds. */
export const toChartData = (candle: Candle) => ({
  time: candle.timestamp,
  open: candle.open,
  high: candle.high,
  low: candle.low,
  close: candle.close,
});

/** Returns the candle's volume as the price chart takes it. */
export const toVolumeData = (candle: Candle) => ({
  time: candle.timestamp,
  value: candle.volume,
});

/**
 * Returns the distance between open and close, the thick part of the bar.
 *
 * @unused No client analyzes candles yet.
 */
export const getBodySize = (candle: Candle) =>
  Math.abs(candle.close - candle.open);

/**
 * Returns the length of the thin line above the body.
 *
 * @unused No client analyzes candles yet.
 */
export const getUpperWickSize = (candle: Candle) =>
  candle.high - Math.max(candle.open, candle.close);

/**
 * Returns the length of the thin line below the body.
 *
 * @unused No client analyzes candles yet.
 */
export const getLowerWickSize = (candle: Candle) =>
  Math.min(candle.open, candle.close) - candle.low;

/**
 * Returns the distance between the highest and the lowest price.
 *
 * @unused No client analyzes candles yet.
 */
export const getRange = (candle: Candle) => candle.high - candle.low;

/**
 * Tells whether the price rose.
 *
 * @unused No client analyzes candles yet.
 */
export const isBullish = (candle: Candle) => candle.close > candle.open;

/**
 * Tells whether the price fell.
 *
 * @unused No client analyzes candles yet.
 */
export const isBearish = (candle: Candle) => candle.close < candle.open;

/**
 * Tells whether the price ended almost where it started: the body is less than
 * 0.1% of the range. Traders read it as indecision.
 *
 * @unused No client analyzes candles yet.
 */
export function isDoji(candle: Candle) {
  const range = getRange(candle);
  return range === 0 || getBodySize(candle) / range < 0.001;
}

/**
 * Tells whether the lower line is at least twice the body and the upper one at
 * most as long as the body. Traders read it as a possible end of a fall.
 *
 * @unused No client analyzes candles yet.
 */
export function isHammer(candle: Candle) {
  const body = getBodySize(candle);
  if (body === 0) return false;
  return (
    getLowerWickSize(candle) >= body * 2 && getUpperWickSize(candle) <= body
  );
}

/**
 * Tells whether the upper line is at least twice the body and the lower one at
 * most as long as the body. Traders read it as a possible end of a rise.
 *
 * @unused No client analyzes candles yet.
 */
export function isShootingStar(candle: Candle) {
  const body = getBodySize(candle);
  if (body === 0) return false;
  return (
    getUpperWickSize(candle) >= body * 2 && getLowerWickSize(candle) <= body
  );
}

/**
 * Tells whether the candle's body covers the whole body of the previous candle,
 * and only one of the two rose.
 *
 * @unused No client analyzes candles yet.
 */
export function isEngulfing(candle: Candle, previous: Candle) {
  if (isBullish(candle) === isBullish(previous)) return false;
  return (
    Math.max(candle.open, candle.close) >=
      Math.max(previous.open, previous.close) &&
    Math.min(candle.open, candle.close) <=
      Math.min(previous.open, previous.close)
  );
}

/**
 * Tells whether the last price is above the average price.
 *
 * @unused No client shows the average price yet.
 */
export const isPriceAboveVWAP = (candle: Candle) => candle.close > candle.vwap;

/**
 * Tells whether the last price is below the average price.
 *
 * @unused No client shows the average price yet.
 */
export const isPriceBelowVWAP = (candle: Candle) => candle.close < candle.vwap;

/**
 * Returns how far the last price is from the average price, in percent. It is
 * negative below the average.
 *
 * @unused No client shows the average price yet.
 */
export const getVWAPDeviation = (candle: Candle) =>
  ((candle.close - candle.vwap) / candle.vwap) * 100;

/**
 * Formats the day the period starts: `12/3/2023`
 *
 * @unused The price chart formats times itself.
 */
export const formatDate = (candle: Candle, locale = 'en-US') =>
  new Date(candle.timestamp * 1000).toLocaleDateString(locale);

/**
 * Formats the time the period starts: `12:00:00 PM`
 *
 * @unused The price chart formats times itself.
 */
export const formatTime = (candle: Candle, locale = 'en-US') =>
  new Date(candle.timestamp * 1000).toLocaleTimeString(locale);

/**
 * Formats the day and time the period starts: `12/3/2023, 12:00:00 PM`
 *
 * @unused The price chart formats times itself.
 */
export const formatDateTime = (candle: Candle, locale = 'en-US') =>
  new Date(candle.timestamp * 1000).toLocaleString(locale);

/**
 * Formats a price: `50000.123456` with 2 decimals → `50000.12`
 *
 * @unused The price chart formats prices itself.
 */
export const formatPrice = (price: number, decimals: number) =>
  price.toFixed(decimals);

/**
 * Formats the volume: `125.567` → `125.57`
 *
 * @unused The price chart formats the volume itself.
 */
export const formatVolume = (candle: Candle, decimals = 2) =>
  candle.volume.toFixed(decimals);

/**
 * Formats the average price: `50300.123456` with 2 decimals → `50300.12`
 *
 * @unused No client shows the average price yet.
 */
export const formatVWAP = (candle: Candle, decimals: number) =>
  candle.vwap.toFixed(decimals);

/**
 * Returns the change from open to close, in percent.
 *
 * @unused No client shows a candle's change yet.
 */
export const getChangePercentage = (candle: Candle) =>
  ((candle.close - candle.open) / candle.open) * 100;

/**
 * Formats the change from open to close: `+2.00%` or `-1.50%`
 *
 * @unused No client shows a candle's change yet.
 */
export function formatChangePercentage(candle: Candle) {
  const change = getChangePercentage(candle);
  return `${change >= 0 ? '+' : ''}${change.toFixed(2)}%`;
}
