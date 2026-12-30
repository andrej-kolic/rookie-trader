# Trading pairs

`TradingPair` describes one Kraken market, such as BTC/USD: its precision, its smallest order and whether it can be traded now. `watchTradingPairs` streams all of Kraken's markets as a map from symbol to `TradingPair`.

```typescript
import { formatPrice, isTradeable, watchTradingPairs } from '@repo/core';

watchTradingPairs().subscribe((pairs) => {
  const pair = pairs.get('BTC/USD');
  if (!pair || !isTradeable(pair)) return;

  formatPrice(pair, 45123.456); // '45123.5'
});
```

A pair is plain data, and functions take it first:

- **Trading status**: `isTradeable(pair)`
- **Text to show**: `formatPrice(pair, price)`, `formatQuantity(pair, quantity)`, and `formatShortQuantity(pair, quantity)`, which drops decimals of large quantities: `1234.5678` → `1,234.57`

[`trading-pair.ts`](trading-pair.ts) has more functions that no client uses yet, tagged `@unused`, such as `validateOrderSize` for an order form. To use one, export it from [`src/index.ts`](../index.ts) and remove the tag.

Kraken's values are not checked when they are mapped.
