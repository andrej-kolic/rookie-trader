/**
 * Logic shared by every client: Kraken's streams, API functions, models and
 * stores.
 * Plain TypeScript with no React, DOM or Node APIs, so a web app, mobile app,
 * CLI or MCP server can use it.
 */

export { toError } from './error-utils';

export { fetchOHLC, type OHLCInterval } from './kraken/kraken-rest-api';

export type { Balance } from './account/Balance';
export type { Order } from './account/Order';
export type { Trade } from './account/Trade';
export { watchBalances, watchExecutions } from './account/account-streams';

export { createAuthStore, type AuthState } from './auth/auth-store';
export type { AccountAuth } from './auth/ws-token';

export type { Candle } from './candles/Candle';
export { mapOHLCResponse, mergeCandles } from './candles/candle-mapper';

export { TradingPair } from './markets/TradingPair';
export { createTradingStore, type TradingState } from './markets/trading-store';
export { watchTradingPairs } from './markets/trading-pairs-stream';

export {
  watchOrderBook,
  type OrderBookDepth,
} from './order-book/order-book-stream';
export { getMaxCumulativeTotal } from './order-book/order-book-utils';

export { SystemStatus } from './system-status/SystemStatus';
export { watchSystemStatus } from './system-status/system-status-stream';

export { watchTicker } from './ticker/ticker-stream';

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
export {
  createTradeHistory,
  NO_TRADE_HISTORY,
  type TradeHistoryState,
} from './trade-history/trade-history';
export { countTrades } from './trade-history/trade-history-api';
