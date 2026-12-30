import type { PublicWsTypes } from 'ts-kraken';
import type { TradingPair } from './trading-pair';

type InstrumentPairDTO =
  PublicWsTypes.PublicSubscriptionUpdate<'instrument'>['data']['pairs'][number];

function mapInstrumentPair(dto: InstrumentPairDTO): TradingPair {
  return {
    symbol: dto.symbol,
    base: dto.base,
    quote: dto.quote,
    status: dto.status,
    qtyMin: dto.qty_min,
    costMin: dto.cost_min,
    qtyIncrement: dto.qty_increment,
    priceIncrement: dto.price_increment,
    qtyPrecision: dto.qty_precision,
    pricePrecision: dto.price_precision,
    costPrecision: dto.cost_precision,
    marginable: dto.marginable,
    marginInitial: dto.margin_initial,
    longPositionLimit: dto.position_limit_long,
    shortPositionLimit: dto.position_limit_short,
    hasIndex: dto.has_index,
  };
}

/** Returns the pairs of a Kraken message by symbol, such as `BTC/USD`. */
export function mapInstrumentPairs(
  pairs: InstrumentPairDTO[],
): Map<string, TradingPair> {
  const pairMap = new Map<string, TradingPair>();

  for (const dto of pairs) {
    const pair = mapInstrumentPair(dto);
    pairMap.set(pair.symbol, pair);
  }

  return pairMap;
}
