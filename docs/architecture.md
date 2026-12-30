# Architecture

How the app is put together and why. For what each part of the page does, see [Features](features.md).

## Packages

- **`packages/core`** (`@repo/core`) holds everything that needs no React and no browser: Kraken's streams, backend calls, models and stores. It is plain TypeScript, so a mobile app or a CLI could use it too. A browser or Node API used in it fails `pnpm check:type` or `pnpm lint`. Why: [T0019-shared-core-package](template/decisions/T0019-shared-core-package.md).
- **`packages/web`** (`@repo/web`) is the React app. Three thin apps (`apps/app-vite`, `apps/app-webpack`, `apps/app-esbuild`) bundle it with different tools.
- **`packages/ui`** (`@repo/ui`) holds the presentational components, developed in Storybook (`apps/ui-storybook`). They take formatted strings as props and know nothing about Kraken.

Data flows from Kraken through `core`, then `web`'s hooks, then `ui`.

## Inside `packages/core`

One folder per feature in `packages/core/src/`. Other packages import only what `index.ts` exports.

| Folder           | What it holds                                                                                                                         |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `kraken/`        | The connection to Kraken: `kraken-ws-api.ts` (streams), `kraken-rest-api.ts` (requests). Returns Kraken's own types from `ts-kraken`. |
| `markets/`       | `TradingPair`, and the store of the selected pair                                                                                     |
| `ticker/`        | `Ticker`                                                                                                                              |
| `order-book/`    | `OrderBook` and `OrderBookLevel`, and how an update is merged into the book                                                           |
| `candles/`       | `Candle`, and how new candles are merged into the loaded ones                                                                         |
| `trade-history/` | Past trades: the backend requests, `HistoricalTrade`, and the filter of the History page                                              |
| `account/`       | `Balance`, `Order`, `Trade`                                                                                                           |
| `auth/`          | Sign-in: the backend requests, `AuthSession`, and the store that signs in, signs out and saves the session                            |
| `system-status/` | `SystemStatus`                                                                                                                        |

A `…-mapper.ts` file turns Kraken's or the backend's data into these models. What differs per client is passed in: the backend's URL to each function that calls it, and the storage to `createAuthStore`.

## Inside `packages/web`

Paths are relative to `packages/web/src/`.

| Folder        | What it holds                                                                                                      |
| ------------- | ------------------------------------------------------------------------------------------------------------------ |
| `config/`     | Values set when the app is built, such as the backend's URL                                                        |
| `stores/`     | The app's one instance of each `core` store, and the hook that reads it. The sign-in store saves to `localStorage` |
| `hooks/`      | Open and close `core`'s subscriptions for React components; return models plus `loading` and `error`               |
| `containers/` | Map models to `@repo/ui` props                                                                                     |
| `pages/`      | The Trade and History pages                                                                                        |

## Live data

Live data comes over Kraken's WebSocket v2 API through `ts-kraken`, as RxJS observables. The price chart is the exception: it polls Kraken's REST OHLC endpoint.

- **Reconnects**: every subscription is wrapped by `withRetryAndShare` in `core`'s `kraken/kraken-ws-api.ts`. It resubscribes 3 seconds after the socket fails or closes, logs a warning for each failure (and each subscribe, close and unsubscribe at `debug` level), and shares one socket subscription between components that ask for the same data.
- **Snapshot, then updates**: the order book, instruments and executions channels first send a full snapshot, then changes. Mappers apply changes to the last known state; for the order book, a quantity of 0 removes a price level.
- **Pair switch**: hooks drop the old pair's data when the selected pair changes, so the page never shows one pair's book under another's name.

## Past trades

The History page reads `GET /trades` from the same backend as sign-in. The response has one JSON trade per line, and the page reads it while it is still arriving:

1. `core`'s `trade-history/json-lines.ts` reads the response in chunks. A chunk can end in the middle of a line, so the unfinished rest waits for the next chunk.
2. `core`'s `trade-history/trade-history-api.ts` checks for the last line, `{"done":true}`. Without it the response broke off, even if it looks complete, and the page shows an error.
3. `web`'s `hooks/use-trade-history.ts` collects the trades. It requests 10,000 at a time, each request continuing after the time and id of the last trade, and the table asks for more 2,000 rows before the end. A jump requests the trades before and after that time in parallel. Earlier trades arrive newest first, so the ones next to the jump time show up at once. Their rows are reserved when the request starts and show "…" until the trade arrives, because adding rows above in many small steps would move the scroll position each time. Reserved rows that stay unused are removed at the start of the period. A new market or period aborts the requests, so trades of the old one never appear.

The total in the period comes from a separate request, `GET /trades/count` (`web`'s `hooks/use-trade-count.ts`), so a slow count never delays the trades.

## Performance limits

The order book can send many updates per second. Every update is merged into a ref, but React state changes at most twice per second (`THROTTLE_MS` in `web`'s `hooks/use-order-book.ts`). The price chart keeps at most 1,000 candles (`MAX_CANDLES` in `core`'s `candles/candle-mapper.ts`). Past trades update the History table at most ten times per second (`UPDATE_INTERVAL_MS` in `web`'s `hooks/use-trade-history.ts`), and the table draws only the rows on the screen. The list stops at 500,000 trades (`MAX_TRADES`), because browsers limit the height of a scrolling area.

When you measure memory on the History page, turn off the React Developer Tools extension or use an Incognito window. The extension keeps every row the table has removed, so DOM nodes grow past a million while scrolling. Without it they fall back to about 1,000.

## Sign-in

Kraken's private REST API sends no CORS headers, so a browser page cannot call it directly. Sign-in therefore goes through **kraken-proxy**, a small backend kept outside this repo. Its URL is set by `APP_REACT_KRAKEN_PROXY_URL` in `packages/web/.env.*`.

1. The login dialog sends the API key and secret to the proxy's `POST /login`.
2. The proxy encrypts them into a token and returns it. It stores nothing, so the token is the session.
3. The app keeps the token in `localStorage` (`kraken_auth_session`) as an `AuthSession`.
4. Before each private WebSocket connect or reconnect, the app calls the proxy's `GET /ws-token` with the token as a Bearer header. The proxy asks Kraken for a WebSocket token and returns it. Kraken accepts a WebSocket token only within 15 minutes of issue, so a fresh one is fetched every time.
5. Private channels (`balances`, `executions`) then connect straight to Kraken's WebSocket with that token; WebSocket connections are not subject to CORS.

Logout clears the stored token and cancels private subscriptions; there is no server-side session to end.

## Logging

Code in `packages/core` and `packages/web` logs with a named logger from `@repo/commons`, never with `console`: `getLogger('core:kraken:kraken-ws-api').debug('ticker BTC/USD subscribing')` prints `[debug] [core:kraken:kraken-ws-api] ticker BTC/USD subscribing`. The name is `core:<feature>:<file>` or `web:<folder>:<file>`.

A dev server logs everything, a build only warnings and errors (`packages/web/src/app/logging.ts`). To see more on the live site, run `localStorage.logLevels = 'core:kraken=debug'` in the browser console and reload. Chrome shows `debug` lines only with "Verbose" ticked in the console's level filter.

Why: [T0039-logger-in-commons](template/decisions/T0039-logger-in-commons.md).

## Styling

Tailwind v4, with theme colours defined as CSS tokens and component variants written with `tailwind-variants`.

## Pages

`WebApp` shows one of the components in `web`'s `pages/`, chosen by `web`'s `hooks/use-route.ts` from the part of the URL after `#`: `#/history` opens History, anything else opens Trade. Leaving Trade closes its subscriptions.

The page name comes after `#` because the site is hosted as plain files. There is no file for an address such as `/history`, so reloading it would show the 404 page.
