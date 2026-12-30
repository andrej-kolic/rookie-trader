export type OrderSide = 'buy' | 'sell';
type OrderStatus =
  | 'pending_new'
  | 'new'
  | 'partially_filled'
  | 'filled'
  | 'canceled'
  | 'expired';

const OPEN_STATUSES: ReadonlySet<OrderStatus> = new Set([
  'pending_new',
  'new',
  'partially_filled',
]);

/** An order placed on the account, as Kraken last reported it. */
export interface Order {
  readonly id: string;
  /** `BTC/USD` */
  readonly symbol: string;
  readonly side: OrderSide;
  /** `limit`, `market` or another of Kraken's order types. */
  readonly type: string;
  /** `null` for order types without a limit price, such as `market`. */
  readonly limitPrice: number | null;
  readonly quantity: number;
  /** How much of `quantity` has been bought or sold so far. */
  readonly filled: number;
  readonly status: OrderStatus;
  /** In milliseconds since 1970. */
  readonly createdAt: number;
}

/** Tells whether the order still waits: not filled, cancelled or expired. */
export const isOpen = (order: Order) => OPEN_STATUSES.has(order.status);

/**
 * Returns a copy of the order with the fields a later report changed, such as
 * `{ filled: 0.5, limitPrice: undefined }`. A field that is `undefined` was not
 * in the report and keeps its value.
 */
export const withChanges = (
  order: Order,
  changes: Partial<
    Pick<Order, 'limitPrice' | 'quantity' | 'filled' | 'status'>
  >,
): Order => ({
  ...order,
  limitPrice: changes.limitPrice ?? order.limitPrice,
  quantity: changes.quantity ?? order.quantity,
  filled: changes.filled ?? order.filled,
  status: changes.status ?? order.status,
});
