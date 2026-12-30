type TradingPairStatus =
  | 'online'
  | 'cancel_only'
  | 'post_only'
  | 'limit_only'
  | 'reduce_only'
  | 'delisted'
  | 'maintenance'
  | 'work_in_progress';

/** One Kraken market, as its WebSocket's instrument channel describes it. */
export interface TradingPair {
  /** `BTC/USD`, which also identifies the pair. */
  readonly symbol: string;
  /** The currency bought or sold: `BTC`. */
  readonly base: string;
  /** The currency paid with: `USD`. */
  readonly quote: string;
  readonly status: TradingPairStatus;
  /** The smallest order, in the base currency. */
  readonly qtyMin: number;
  /** The smallest order, in the quote currency. */
  readonly costMin: number;
  /** The step between two valid quantities. */
  readonly qtyIncrement: number;
  /** The step between two valid prices. */
  readonly priceIncrement: number;
  /** How many decimals a quantity has. */
  readonly qtyPrecision: number;
  /** How many decimals a price has. */
  readonly pricePrecision: number;
  /** How many decimals a cost has. */
  readonly costPrecision: number;
  /** Whether the pair can be traded with borrowed money. */
  readonly marginable: boolean;
  /** The part of an order's cost to pay oneself: 0.2 allows 5x leverage. */
  readonly marginInitial?: number;
  readonly longPositionLimit?: number;
  readonly shortPositionLimit?: number;
  /** Whether a stop-loss can be triggered by the index price. */
  readonly hasIndex?: boolean;
}

/** Tells whether the pair can be traded now, without any restriction. */
export const isTradeable = (pair: TradingPair) => pair.status === 'online';

/** Formats a price with the pair's decimals: `45123.456` → `45123.5` */
export const formatPrice = (pair: TradingPair, price: number) =>
  price.toFixed(pair.pricePrecision);

/** Formats a quantity with all the pair's decimals: `1.5` → `1.50000000` */
export const formatQuantity = (pair: TradingPair, quantity: number) =>
  quantity.toFixed(pair.qtyPrecision);

function getShortDecimals(quantity: number) {
  if (quantity >= 100) return 2;
  return quantity >= 1 ? 4 : Infinity;
}

/**
 * Formats a quantity for a narrow space. Larger quantities get fewer decimals,
 * and never more than the pair has. With a pair that has 8 decimals:
 *
 * - `1234.5` → `1,234.5` (at most 2 decimals from 100 up)
 * - `12.3456789` → `12.3457` (at most 4 decimals from 1 up)
 * - `0.123456789` → `0.12345679`
 */
export function formatShortQuantity(pair: TradingPair, quantity: number) {
  const decimals = Math.min(getShortDecimals(quantity), pair.qtyPrecision);
  const [integer = '', fraction = ''] = quantity.toFixed(decimals).split('.');

  // Puts a comma before each group of three digits: 1234567 → 1,234,567
  const withCommas = integer.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const withoutZeros = fraction.replace(/0+$/, '');
  return withoutZeros ? `${withCommas}.${withoutZeros}` : withCommas;
}

/**
 * Tells whether market orders are allowed.
 *
 * @unused No client places orders yet.
 */
export const isMarketOrderAllowed = (pair: TradingPair) =>
  pair.status !== 'limit_only';

/**
 * Tells whether new positions can be opened.
 *
 * @unused No client places orders yet.
 */
export const canOpenPosition = (pair: TradingPair) =>
  pair.status !== 'reduce_only';

/**
 * Tells whether orders can only be cancelled.
 *
 * @unused No client places orders yet.
 */
export const isCancelOnly = (pair: TradingPair) =>
  pair.status === 'cancel_only';

/**
 * Checks a quantity against the pair's smallest order:
 * `{ valid: false, error: 'Minimum order size is 0.00005 BTC' }`.
 *
 * @unused No client places orders yet.
 */
export function validateOrderSize(pair: TradingPair, quantity: number) {
  if (quantity < pair.qtyMin) {
    return {
      valid: false,
      error: `Minimum order size is ${pair.qtyMin} ${pair.base}`,
    };
  }
  return { valid: true };
}

/**
 * Checks a cost against the pair's smallest order:
 * `{ valid: false, error: 'Minimum order cost is 0.5 USD' }`.
 *
 * @unused No client places orders yet.
 */
export function validateOrderCost(pair: TradingPair, cost: number) {
  if (cost < pair.costMin) {
    return {
      valid: false,
      error: `Minimum order cost is ${pair.costMin} ${pair.quote}`,
    };
  }
  return { valid: true };
}

/**
 * Formats a cost with the pair's decimals: `123.456789` → `123.45679`
 *
 * @unused No client places orders yet.
 */
export const formatCost = (pair: TradingPair, cost: number) =>
  cost.toFixed(pair.costPrecision);

/**
 * Returns the pair's symbol.
 *
 * @unused Clients read `symbol`.
 */
export const getSymbol = (pair: TradingPair) => pair.symbol;

/**
 * Tells whether the pair can be traded with borrowed money.
 *
 * @unused Clients read `marginable`.
 */
export const hasMargin = (pair: TradingPair) => pair.marginable;

/**
 * Returns the part of an order's cost to pay oneself, or `null` when the pair
 * has no margin trading.
 *
 * @unused Clients read `marginInitial`.
 */
export const getMarginRequirement = (pair: TradingPair) =>
  pair.marginInitial ?? null;
