import type { PublicRestTypes } from 'ts-kraken';
import type { TradingPair } from './trading-pair';

type AssetPairDTO =
  PublicRestTypes.PublicRestEndpoints.AssetPairs.Result[string];

function mapTradingPair(id: string, dto: AssetPairDTO): TradingPair {
  // Determine margin capability
  const maxLeverage = Math.max(...dto.leverage_buy, ...dto.leverage_sell, 0);
  const marginable = maxLeverage > 1;
  const marginInitial = marginable ? 1 / maxLeverage : undefined;

  // Calculate quantity increment from lot decimals
  const qtyIncrement = Math.pow(10, -dto.lot_decimals);

  return {
    symbol: dto.wsname || dto.altname || id,
    base: dto.base,
    quote: dto.quote,
    status: dto.status,
    qtyMin: parseFloat(dto.ordermin || '0'),
    costMin: parseFloat(dto.costmin || '0'),
    qtyIncrement,
    priceIncrement: parseFloat(dto.tick_size || '0'),
    qtyPrecision: dto.lot_decimals,
    pricePrecision: dto.pair_decimals,
    costPrecision: dto.cost_decimals,
    marginable,
    marginInitial,
    longPositionLimit: dto.long_position_limit,
    shortPositionLimit: dto.short_position_limit,
    hasIndex: false, // Kraken's REST answer doesn't say
  };
}

/**
 * Returns the pairs of Kraken's REST answer by Kraken's id, such as `XXBTZUSD`.
 *
 * @deprecated Use `watchTradingPairs`, which emits the pairs already mapped.
 */
export function mapTradingPairs(
  result: PublicRestTypes.PublicRestEndpoints.AssetPairs.Result,
): Map<string, TradingPair> {
  const pairs = new Map<string, TradingPair>();

  for (const [id, dto] of Object.entries(result)) {
    pairs.set(id, mapTradingPair(id, dto));
  }

  return pairs;
}
