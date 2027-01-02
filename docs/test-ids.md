# Test IDs

The `data-testid` of each page region, which `pnpm browser` and `pnpm check:page-split` find it by. When to add one: [Component validation contract](template/component-validation-contract.md).

| `data-testid`  | Component                            | File                                                     |
| -------------- | ------------------------------------ | -------------------------------------------------------- |
| `trade-page`   | `TradePage` (`/BTC-USD`)             | `packages/web/src/pages/trade/index.tsx`                 |
| `history-page` | `HistoryPage` (`/history`)           | `packages/web/src/pages/history/index.tsx`               |
| `not-found`    | `NotFound` (no page at this address) | `packages/web/src/components/NotFound/index.tsx`         |
| `app-error`    | `AppErrorBoundary` (the app failed)  | `packages/web/src/components/AppErrorBoundary/index.tsx` |
| `route-error`  | `RouteError` (a page that failed)    | `packages/web/src/components/RouteError/index.tsx`       |
