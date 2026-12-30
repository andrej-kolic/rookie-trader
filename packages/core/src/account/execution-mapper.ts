import type { PrivateWsTypes } from 'ts-kraken';
import { isOpen, type Order, withChanges } from './order';
import type { Trade } from './trade';

// Update reports carry only the fields that changed, whatever the type says
type ExecutionDTO = Partial<
  PrivateWsTypes.PrivateSubscriptionUpdate<'executions'>['data'][0]
>;

export interface ExecutionsState {
  /** Open orders by order id */
  orders: ReadonlyMap<string, Order>;
  /** Fills, newest first */
  trades: readonly Trade[];
}

export const EMPTY_EXECUTIONS: ExecutionsState = {
  orders: new Map(),
  trades: [],
};

/** Most fills kept in memory; matches the size of Kraken's trade snapshot */
export const MAX_TRADES = 50;

const getTime = ({ timestamp }: ExecutionDTO) =>
  timestamp ? Date.parse(timestamp) : Date.now();

function mapOrder(dto: ExecutionDTO): Order | null {
  if (
    !dto.order_id ||
    !dto.symbol ||
    !dto.side ||
    !dto.order_type ||
    dto.order_qty === undefined ||
    !dto.order_status
  ) {
    return null;
  }
  return {
    id: dto.order_id,
    symbol: dto.symbol,
    side: dto.side,
    type: dto.order_type,
    limitPrice: dto.limit_price ?? null,
    quantity: dto.order_qty,
    filled: dto.cum_qty ?? 0,
    status: dto.order_status,
    createdAt: getTime(dto),
  };
}

function mapTrade(dto: ExecutionDTO): Trade | null {
  if (
    !dto.exec_id ||
    !dto.order_id ||
    !dto.symbol ||
    !dto.side ||
    dto.last_price === undefined ||
    dto.last_qty === undefined
  ) {
    return null;
  }
  const fee = dto.fees?.[0];
  return {
    id: dto.exec_id,
    orderId: dto.order_id,
    symbol: dto.symbol,
    side: dto.side,
    price: dto.last_price,
    quantity: dto.last_qty,
    cost: dto.cost ?? dto.last_price * dto.last_qty,
    fee: fee ? { asset: fee.asset, amount: fee.qty } : null,
    time: getTime(dto),
  };
}

/**
 * Applies one executions-channel message to the open orders and recent
 * fills. A snapshot replaces the open orders, so orders closed while the
 * connection was down drop out; fills are merged either way. Orders leave the
 * list once filled, cancelled or expired; reports for orders not in the list
 * are ignored unless they describe a new open order in full.
 */
export function applyExecutions(
  state: ExecutionsState,
  message: { type: 'snapshot' | 'update'; data: ExecutionDTO[] },
): ExecutionsState {
  const reports = message.data;
  const orders = new Map(message.type === 'snapshot' ? [] : state.orders);
  const newTrades: Trade[] = [];

  for (const dto of reports) {
    if (dto.exec_type === 'trade') {
      const trade = mapTrade(dto);
      if (trade) newTrades.push(trade);
    }

    if (!dto.order_id) continue;
    const existing = orders.get(dto.order_id);
    const order = existing
      ? withChanges(existing, {
          // Amend reports carry a new price or quantity
          limitPrice: dto.limit_price,
          quantity: dto.order_qty,
          filled: dto.cum_qty,
          status: dto.order_status,
        })
      : dto.exec_type === 'trade'
        ? null
        : mapOrder(dto);

    if (order && isOpen(order)) {
      orders.set(order.id, order);
    } else {
      orders.delete(dto.order_id);
    }
  }

  if (newTrades.length === 0) return { orders, trades: state.trades };

  const seen = new Set(state.trades.map((trade) => trade.id));
  const trades = [
    ...newTrades.filter((trade) => !seen.has(trade.id)),
    ...state.trades,
  ];
  trades.sort((a, b) => b.time - a.time);

  return { orders, trades: trades.slice(0, MAX_TRADES) };
}
