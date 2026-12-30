/**
 * How a pair is written in the page address: `BTC/USD` ↔ `/BTC-USD`. No Kraken
 * pair has a `-` in its name.
 */

/** Opened when the address names no pair, or one that doesn't exist. */
export const DEFAULT_PAIR = 'BTC/USD';

/** `BTC-USD` → `BTC/USD` */
export const toPair = (addressPart: string) => addressPart.replace('-', '/');

/** `BTC/USD` → `BTC-USD` */
export const toAddressPart = (pair: string) => pair.replace('/', '-');

/**
 * Tells whether a text is written like a pair. `NOPE/USD` is, although Kraken
 * has no such pair; `favicon` is not.
 */
export const isPairLike = (text: string) => /^[^/-]+\/[^/-]+$/.test(text);
