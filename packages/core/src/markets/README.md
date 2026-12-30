# Trading pairs

`TradingPair` describes one Kraken market, such as BTC/USD: its precision, its smallest order and whether it can be traded now. `watchTradingPairs` streams all of Kraken's markets as a map from symbol to `TradingPair`.

```typescript
import { watchTradingPairs } from '@repo/core';

watchTradingPairs().subscribe((pairs) => {
  const pair = pairs.get('BTC/USD');
  if (!pair?.isTradeable()) return;

  pair.validateOrderSize(0.001); // { valid: true }
  pair.formatPrice(45123.456); // '45123.5'
});
```

- **Trading status**: `isTradeable()`, `isMarketOrderAllowed()`, `canOpenPosition()`, `isCancelOnly()`
- **Order limits**: `validateOrderSize(volume)`, `validateOrderCost(cost)`
- **Text to show**: `formatPrice(price)`, `formatVolume(volume)`, `formatCost(cost)`, `getDisplayName()`, `getSymbol()`
- **Margin**: `hasMargin()`, `getMarginRequirement()`

Kraken's values are not checked when they are mapped.
