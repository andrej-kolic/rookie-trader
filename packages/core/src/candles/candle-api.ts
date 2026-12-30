import { publicRestRequest } from 'ts-kraken';

/**
 * Valid time intervals for OHLC data in minutes
 */
export type OHLCInterval = 1 | 5 | 15 | 30 | 60 | 240 | 1440 | 10080 | 21600;

/**
 * Fetch OHLC (candlestick) data from Kraken
 * @param pair - Trading pair (e.g., 'XBTUSD')
 * @param interval - Time interval in minutes (1, 5, 15, 30, 60, 240, 1440,
 *   10080, 21600)
 * @param since - Optional Unix timestamp to fetch data from
 * @returns Promise with OHLC data
 */
export async function fetchOHLC(
  pair: string,
  interval: OHLCInterval,
  since?: number,
) {
  return publicRestRequest<'OHLC'>({
    url: 'OHLC',
    params: {
      pair,
      interval,
      ...(since && { since }),
    },
  });
}
