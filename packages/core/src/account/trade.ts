import type { OrderSide } from './order';

/** One fill of an order on the account: an order can be filled in parts. */
export interface Trade {
  readonly id: string;
  readonly orderId: string;
  /** `BTC/USD` */
  readonly symbol: string;
  readonly side: OrderSide;
  readonly price: number;
  readonly quantity: number;
  /** Price × quantity, in the quote currency. */
  readonly cost: number;
  /** `null` when the fill had no fee. */
  readonly fee: { readonly asset: string; readonly amount: number } | null;
  /** In milliseconds since 1970. */
  readonly time: number;
}
