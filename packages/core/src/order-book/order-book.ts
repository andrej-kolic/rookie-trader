/** One price in the order book, and how much is offered at it. */
export interface OrderBookLevel {
  readonly price: number;
  readonly quantity: number;
  /** The quantities added up from the best price to this one. */
  readonly total: number;
}

/** What buyers and sellers offer on one market, best price first. */
export interface OrderBook {
  /** `BTC/USD` */
  readonly symbol: string;
  /** What buyers offer, highest price first. */
  readonly bids: readonly OrderBookLevel[];
  /** What sellers ask, lowest price first. */
  readonly asks: readonly OrderBookLevel[];
  /** When Kraken sent the last change, in milliseconds since 1970. */
  readonly timestamp: number;
  /** Kraken's checksum of the ten best levels per side. */
  readonly checksum: number;
}

/** Returns the highest price a buyer offers, or `null` without buyers. */
export const getBestBid = (book: OrderBook) => book.bids[0] ?? null;

/** Returns the lowest price a seller asks, or `null` without sellers. */
export const getBestAsk = (book: OrderBook) => book.asks[0] ?? null;

/**
 * Returns the difference between the best ask and the best bid, or 0 when a
 * side is empty.
 */
export function getSpread(book: OrderBook) {
  const bestBid = getBestBid(book);
  const bestAsk = getBestAsk(book);
  return bestBid && bestAsk ? bestAsk.price - bestBid.price : 0;
}

/**
 * Returns the price halfway between the best bid and the best ask, or 0 when a
 * side is empty.
 */
export function getMidPrice(book: OrderBook) {
  const bestBid = getBestBid(book);
  const bestAsk = getBestAsk(book);
  return bestBid && bestAsk ? (bestBid.price + bestAsk.price) / 2 : 0;
}

/** Returns the spread in percent of the mid price, or 0 without a price. */
export function getSpreadPercentage(book: OrderBook) {
  const midPrice = getMidPrice(book);
  return midPrice === 0 ? 0 : (getSpread(book) / midPrice) * 100;
}

/** Formats the spread in percent of the mid price: `0.0237%` */
export const formatSpreadPercentage = (book: OrderBook) =>
  `${getSpreadPercentage(book).toFixed(4)}%`;

const sumQuantities = (levels: readonly OrderBookLevel[]) =>
  levels.reduce((sum, level) => sum + level.quantity, 0);

/**
 * Returns the quantity all buyers in the book offer to buy.
 *
 * @unused No client shows it yet.
 */
export const getTotalBidVolume = (book: OrderBook) => sumQuantities(book.bids);

/**
 * Returns the quantity all sellers in the book offer to sell.
 *
 * @unused No client shows it yet.
 */
export const getTotalAskVolume = (book: OrderBook) => sumQuantities(book.asks);

/**
 * Returns the buyers' quantity divided by the sellers': 2 when twice as much is
 * wanted as offered. Returns `Infinity` without sellers, and 1 for an empty
 * book.
 *
 * @unused No client shows it yet.
 */
export function getVolumeImbalance(book: OrderBook) {
  const bidVolume = getTotalBidVolume(book);
  const askVolume = getTotalAskVolume(book);
  if (askVolume === 0) return bidVolume > 0 ? Infinity : 1;
  return bidVolume / askVolume;
}

/**
 * Tells whether the book has both buyers and sellers.
 *
 * @unused No client needs it: an empty side is shown as an empty list.
 */
export const isValid = (book: OrderBook) =>
  book.bids.length > 0 && book.asks.length > 0;

/**
 * Tells whether nothing is offered at the level's price.
 *
 * @unused An update with quantity 0 already removes the level.
 */
export const isEmpty = (level: OrderBookLevel) => level.quantity === 0;

/**
 * Returns a copy of the level with another quantity and the same total.
 *
 * @unused A changed level is made from Kraken's message instead.
 */
export const withQuantity = (
  level: OrderBookLevel,
  quantity: number,
): OrderBookLevel => ({ ...level, quantity });
