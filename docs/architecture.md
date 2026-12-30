# Architecture

How the app is put together and why. For what each part of the page does, see [Features](features.md).

## Packages

The app lives in `packages/web`, a React library. Three thin apps (`apps/app-vite`, `apps/app-webpack`, `apps/app-esbuild`) bundle the same library with different tools. Presentational components live in `packages/ui` (`@repo/ui`) and are developed in Storybook (`apps/ui-storybook`); they take formatted strings as props and know nothing about Kraken.

## Layers in `packages/web`

Data flows from Kraken inward, then out to the UI. Each layer only imports the ones listed above it. Paths are relative to `packages/web/src/`.

| Layer      | Folder        | Job                                                                                                                                                                                          |
| ---------- | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| API        | `api/`        | Talks to Kraken (`kraken-ws-api.ts`, `kraken-rest-api.ts`) and the backend (`auth-api.ts` for sign-in, `trade-history-api.ts` for past trades). Returns Kraken's own types from `ts-kraken`. |
| Domain     | `domain/`     | Classes with business methods, no framework code: `TradingPair`, `Ticker`, `OrderBook`, `Candle`, `SystemStatus`, `AuthSession`, `Balance`, `Order`, `Trade`.                                |
| Mappers    | `mappers/`    | Turn Kraken responses into domain objects; merge incremental updates.                                                                                                                        |
| State      | `state/`      | Zustand stores: the selected pair, the auth session. Setters only.                                                                                                                           |
| Services   | `services/`   | Business logic that isn't tied to React: `auth-service.ts` (login, logout, session storage).                                                                                                 |
| Hooks      | `hooks/`      | Open and close subscriptions for React components; return domain objects plus `loading` and `error`.                                                                                         |
| Containers | `containers/` | Map domain objects to `@repo/ui` props.                                                                                                                                                      |

## Live data

Live data comes over Kraken's WebSocket v2 API through `ts-kraken`, as RxJS observables. The price chart is the exception: it polls Kraken's REST OHLC endpoint.

- **Reconnects**: every subscription is wrapped by `withRetryAndShare` in `api/kraken-ws-api.ts`. It resubscribes 3 seconds after the socket fails or closes, logs a warning for each failure (and each subscribe, close and unsubscribe at `debug` level), and shares one socket subscription between components that ask for the same data.
- **Snapshot, then updates**: the order book, instruments and executions channels first send a full snapshot, then changes. Mappers apply changes to the last known state; for the order book, a quantity of 0 removes a price level.
- **Pair switch**: hooks drop the old pair's data when the selected pair changes, so the page never shows one pair's book under another's name.

## Past trades

The History page reads `GET /trades` from the same backend as sign-in. The response has one JSON trade per line, and the page reads it while it is still arriving:

1. `utils/json-lines.ts` reads the response in chunks. A chunk can end in the middle of a line, so the unfinished rest waits for the next chunk.
2. `api/trade-history-api.ts` checks for the last line, `{"done":true}`. Without it the response broke off, even if it looks complete, and the page shows an error.
3. `hooks/use-trade-history.ts` collects the trades. It requests 10,000 at a time, each request continuing after the time and id of the last trade, and the table asks for more 2,000 rows before the end. A jump requests the trades before and after that time in parallel. Earlier trades arrive newest first, so the ones next to the jump time show up at once. Their rows are reserved when the request starts and show "…" until the trade arrives, because adding rows above in many small steps would move the scroll position each time. Reserved rows that stay unused are removed at the start of the period. A new market or period aborts the requests, so trades of the old one never appear.

The total in the period comes from a separate request, `GET /trades/count` (`hooks/use-trade-count.ts`), so a slow count never delays the trades.

## Performance limits

The order book can send many updates per second. Every update is merged into a ref, but React state changes at most twice per second (`THROTTLE_MS` in `hooks/use-order-book.ts`). The price chart keeps at most 1,000 candles (`MAX_CANDLES` in `mappers/candle-mapper.ts`). Past trades update the History table at most ten times per second (`UPDATE_INTERVAL_MS` in `hooks/use-trade-history.ts`), and the table draws only the rows on the screen. The list stops at 500,000 trades (`MAX_TRADES`), because browsers limit the height of a scrolling area.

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

Code in `packages/web` logs with a named logger from `@repo/commons`, never with `console`: `getLogger('web:api:kraken-ws-api').debug('ticker BTC/USD subscribing')` prints `[debug] [web:api:kraken-ws-api] ticker BTC/USD subscribing`. The name is `web:<folder>:<file>`.

A dev server logs everything, a build only warnings and errors (`src/app/logging.ts`). To see more on the live site, run `localStorage.logLevels = 'web:api=debug'` in the browser console and reload. Chrome shows `debug` lines only with "Verbose" ticked in the console's level filter.

Why: [T0039-logger-in-commons](template/decisions/T0039-logger-in-commons.md).

## Styling

Tailwind v4, with theme colours defined as CSS tokens and component variants written with `tailwind-variants`.

## Pages

`WebApp` shows one of the components in `pages/`, chosen by `hooks/use-route.ts` from the part of the URL after `#`: `#/history` opens History, anything else opens Trade. Leaving Trade closes its subscriptions.

The page name comes after `#` because the site is hosted as plain files. There is no file for an address such as `/history`, so reloading it would show the 404 page.
