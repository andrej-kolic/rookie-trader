import type { PublicWsTypes } from 'ts-kraken';
import type { OrderBook, OrderBookLevel } from './order-book';
import {
  calculateCumulativeTotals,
  mergePriceLevels,
} from './order-book-utils';
import { removeCrossedOrders } from './order-book-sanitizer';

type OrderBookDTO = PublicWsTypes.PublicSubscriptionUpdate<'book'>['data'][0];
interface PriceLevelDTO {
  price: number;
  qty: number;
}

const mapLevel = (dto: PriceLevelDTO): OrderBookLevel => ({
  price: dto.price,
  quantity: dto.qty,
  total: 0,
});

/** Turns a full order book from Kraken into the model, with its totals. */
export function mapOrderBook(dto: OrderBookDTO): OrderBook {
  return {
    symbol: dto.symbol,
    bids: calculateCumulativeTotals(dto.bids.map(mapLevel)),
    asks: calculateCumulativeTotals(dto.asks.map(mapLevel)),
    timestamp: Date.parse(dto.timestamp),
    checksum: dto.checksum,
  };
}

/**
 * Merges incremental order book update into existing order book
 * Handles adding, updating, and removing price levels
 *
 * @param current Current OrderBook state
 * @param updateDto Incremental update data
 * @returns New OrderBook with merged changes
 */
export function mergeOrderBookUpdate(
  current: OrderBook,
  updateDto: OrderBookDTO,
  depth: number,
): OrderBook {
  // Merge with explicit side information to ensure correct sorting
  let newBids = mergePriceLevels(current.bids, updateDto.bids, 'bid');
  let newAsks = mergePriceLevels(current.asks, updateDto.asks, 'ask');

  // Remove crossed orders (can occur due to separate bid/ask updates arriving
  // out of sync)
  const sanitized = removeCrossedOrders(newBids, newAsks);
  newBids = sanitized.sanitizedBids;
  newAsks = sanitized.sanitizedAsks;

  // Truncate to subscribed depth to prevent unbounded growth
  // Kraken API docs: "after each update, the book should be truncated to your
  // subscribed depth"
  if (newBids.length > depth) {
    newBids = newBids.slice(0, depth);
  }
  if (newAsks.length > depth) {
    newAsks = newAsks.slice(0, depth);
  }

  return {
    symbol: updateDto.symbol,
    bids: calculateCumulativeTotals(newBids),
    asks: calculateCumulativeTotals(newAsks),
    timestamp: Date.parse(updateDto.timestamp),
    checksum: updateDto.checksum,
  };
}
