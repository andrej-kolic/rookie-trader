import type { OrderSide } from '../account/Order';

/** One past trade on the market, made by anyone. */
export interface HistoricalTrade {
  readonly id: number;
  /**
   * Text such as `2026-03-01T00:00:00.037811Z`, in UTC. A `Date` would drop the
   * last three digits, which are needed to tell close trades apart.
   */
  readonly time: string;
  readonly price: number;
  readonly volume: number;
  readonly side: OrderSide;
  readonly orderType: 'limit' | 'market';
}
