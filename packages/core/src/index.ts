/**
 * Logic shared by every client: Kraken's streams, API functions, models and
 * stores.
 * Plain TypeScript with no React, DOM or Node APIs, so a web app, mobile app,
 * CLI or MCP server can use it.
 */

export { toError } from './error-utils';

export {
  subscribeToBalances,
  subscribeToExecutions,
  subscribeToInstrument,
  subscribeToOrderBook,
  subscribeToStatus,
  subscribeToTicker,
} from './kraken/kraken-ws-api';
export { fetchOHLC, type OHLCInterval } from './kraken/kraken-rest-api';

export type { Balance } from './account/Balance';
export type { Order } from './account/Order';
export type { Trade } from './account/Trade';
export { mapBalance } from './account/balance-mapper';
export {
  applyExecutions,
  EMPTY_EXECUTIONS,
  type ExecutionsState,
} from './account/execution-mapper';

export { createAuthStore, type AuthState } from './auth/auth-store';

export type { Candle } from './candles/Candle';
export { mapOHLCResponse, mergeCandles } from './candles/candle-mapper';

export { TradingPair } from './markets/TradingPair';
export { mapInstrumentPairs } from './markets/instrument-mapper';
export { createTradingStore, type TradingState } from './markets/trading-store';

export type { OrderBook } from './order-book/OrderBook';
export {
  mapOrderBook,
  mergeOrderBookUpdate,
} from './order-book/order-book-mapper';
export { getMaxCumulativeTotal } from './order-book/order-book-utils';

export { SystemStatus } from './system-status/SystemStatus';
export { mapSystemStatus } from './system-status/system-status-mapper';

export type { Ticker } from './ticker/Ticker';
export { mapTicker } from './ticker/ticker-mapper';

export type { HistoricalTrade } from './trade-history/HistoricalTrade';
export {
  getDefaultJumpTime,
  getNextDay,
  getPeriodError,
  HISTORY_FIRST_DAY,
  HISTORY_LAST_DAY,
  HISTORY_MARKETS,
  isTimeInPeriod,
  parseTradeHistoryFilter,
  type HistoryMarket,
  type HistoryPeriod,
  type TradeHistoryFilter,
} from './trade-history/TradeHistoryFilter';
export { mapHistoricalTrade } from './trade-history/historical-trade-mapper';
export {
  countTrades,
  streamTrades,
  type TradesQuery,
} from './trade-history/trade-history-api';
