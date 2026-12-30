/**
 * Logic shared by every client: Kraken's streams, API functions, models,
 * TanStack Query definitions and stores.
 * Plain TypeScript with no React, DOM or Node APIs, so a web app, mobile app,
 * CLI or MCP server can use it.
 */

export { toError } from './error-utils';

export type { Balance } from './account/balance';
export type { Order } from './account/order';
export type { Trade } from './account/trade';
export { watchBalances, watchExecutions } from './account/account-streams';

export { createAuthStore, type AuthState } from './auth/auth-store';
export type { AccountAuth } from './auth/ws-token';

export { type Candle, toChartData, toVolumeData } from './candles/candle';
export type { OHLCInterval } from './candles/candle-api';
export { candleQueries } from './candles/queries';

export {
  formatPrice,
  formatQuantity,
  formatShortQuantity,
  isTradeable,
  type TradingPair,
} from './markets/trading-pair';
export { createTradingStore, type TradingState } from './markets/trading-store';
export { watchTradingPairs } from './markets/trading-pairs-stream';

export { formatSpreadPercentage, getSpread } from './order-book/order-book';
export {
  watchOrderBook,
  type OrderBookDepth,
} from './order-book/order-book-stream';
export { getMaxCumulativeTotal } from './order-book/order-book-utils';

export { SystemStatus } from './system-status/system-status';
export { watchSystemStatus } from './system-status/system-status-stream';

export { formatChangePct, isPriceRising } from './ticker/ticker';
export { watchTicker } from './ticker/ticker-stream';

export type { HistoricalTrade } from './trade-history/historical-trade';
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
} from './trade-history/trade-history-filter';
export {
  createTradeHistory,
  NO_TRADE_HISTORY,
  type TradeHistoryState,
} from './trade-history/trade-history';
export { tradeHistoryQueries } from './trade-history/queries';
