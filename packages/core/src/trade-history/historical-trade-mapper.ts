import type { TradeRow } from './trade-history-api';
import type { HistoricalTrade } from './historical-trade';

export function mapHistoricalTrade(row: TradeRow): HistoricalTrade {
  return {
    id: row.trade_id,
    time: row.time,
    price: row.price,
    volume: row.volume,
    side: row.side,
    orderType: row.order_type,
  };
}
