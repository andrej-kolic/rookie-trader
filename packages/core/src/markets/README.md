# Trading pairs

`TradingPair` describes one Kraken market, such as BTC/USD: its precision, its smallest order and whether it can be traded now. `subscribeToInstrument` streams Kraken's markets, and `mapInstrumentPairs` turns them into a map from symbol to `TradingPair`.

```typescript
import { mapInstrumentPairs, subscribeToInstrument } from '@repo/core';

subscribeToInstrument().subscribe(({ data }) => {
  const pair = mapInstrumentPairs(data.pairs).get('BTC/USD');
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
