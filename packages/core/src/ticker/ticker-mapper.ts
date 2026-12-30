import type { PublicWsTypes } from 'ts-kraken';
import type { Ticker } from './ticker';

type TickerDTO = PublicWsTypes.PublicSubscriptionUpdate<'ticker'>['data'][0];

/** Turns the ticker of a Kraken message into the model. */
export function mapTicker(dto: TickerDTO): Ticker {
  return {
    symbol: dto.symbol,
    last: dto.last,
    bid: dto.bid,
    bidQty: dto.bid_qty,
    ask: dto.ask,
    askQty: dto.ask_qty,
    high24h: dto.high,
    low24h: dto.low,
    volume24h: dto.volume,
    vwap: dto.vwap,
    change24h: dto.change,
    changePct24h: dto.change_pct,
    timestamp: Date.now(),
  };
}
