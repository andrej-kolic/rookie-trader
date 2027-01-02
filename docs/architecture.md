# Architecture

How the app is put together and why. For what each part of the page does, see [Features](features.md).

## Packages

- **`packages/core`** (`@repo/core`) holds everything that needs no React and no browser: Kraken's streams, backend calls, models and stores. It is plain TypeScript, so a mobile app or a CLI could use it too. A browser or Node API used in it fails `pnpm check:type` or `pnpm lint`. Why: [T0019-shared-core-package](template/decisions/T0019-shared-core-package.md).
- **`packages/web`** (`@repo/web`) is the React app. Three thin apps (`apps/web-vite`, `apps/web-rspack`, `apps/web-esbuild`) bundle it with different tools.
- **`packages/ui`** (`@repo/ui`) holds the presentational components, developed in Storybook (`apps/ui-storybook`). They take formatted strings as props and know nothing about Kraken.
- **`packages/client-types`** (`@repo/client-types`) lists the environment variables a build accepts ([Environment variables](#environment-variables)).

Data flows from Kraken through `core`, then `web`'s hooks, then `ui`.

## Inside `packages/core`

One folder per feature in `packages/core/src/`. Other packages import only what `index.ts` exports.

| Folder           | What it holds                                                                                              |
| ---------------- | ---------------------------------------------------------------------------------------------------------- |
| `kraken/`        | The connection to Kraken's WebSocket: `kraken-ws-api.ts` (reconnecting streams)                            |
| `markets/`       | `watchTradingPairs`, `TradingPair`, and the store of the selected pair                                     |
| `ticker/`        | `watchTicker`, `Ticker`                                                                                    |
| `order-book/`    | `watchOrderBook`, `OrderBook` and `OrderBookLevel`, and how an update is merged into the book              |
| `candles/`       | `candleQueries`, `Candle`, and how new candles are merged into the loaded ones                             |
| `trade-history/` | Past trades: `createTradeHistory`, `tradeHistoryQueries`, `HistoricalTrade`, the History page's filter     |
| `account/`       | `watchBalances`, `watchExecutions`, `Balance`, `Order`, `Trade`                                            |
| `auth/`          | Sign-in: the backend requests, `AuthSession`, and the store that signs in, signs out and saves the session |
| `system-status/` | `watchSystemStatus`, `SystemStatus`                                                                        |
| `mocks/`         | The fake backend and the fake Kraken ([Fake data](#fake-data))                                             |

A `…-mapper.ts` file turns Kraken's or the backend's data into these models. What differs per client is passed in: the backend's URL to each function that calls it, the session's token to the account streams, and the storage to `createAuthStore`.

## Inside `packages/web`

Paths are relative to `packages/web/src/`.

| Folder             | What it holds                                                                                                                                                 |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `routes/`          | One file per address ([Pages](#pages))                                                                                                                        |
| `pages/`           | The Trade and History pages, each put together from features                                                                                                  |
| `features/`        | One folder per feature, named as in `core`: hooks that read `core`'s streams and requests, and `…Container` components that turn models into `@repo/ui` props |
| `app/`             | The router, how a pair is written in an address, the log levels, and what only some builds load (`optional-features.ts`)                                      |
| `components/`      | What every page shows: the header, sign-in, system status, and the "not found" and error screens                                                              |
| `hooks/`           | Hooks that several features or every page use, such as `useStream` and `useAuth`                                                                              |
| `stores/`          | The app's one instance of each `core` store, and the hook that reads it. The sign-in store saves to `localStorage`                                            |
| `error-reporting/` | Sentry, switched off ([Error reporting](#error-reporting))                                                                                                    |
| `config/`          | Values set when the app is built, such as the backend's URL                                                                                                   |

`pnpm lint` fails when a feature imports another feature or a page, a page imports another page, or shared code (every folder except `routes/`, `pages/` and `features/`) imports a feature or a page. Why: [T0042-pages-built-from-feature-parts](template/decisions/T0042-pages-built-from-feature-parts.md).

`packages/web/polyfills/` holds small stand-ins for the Node modules that `ts-kraken` imports and the browser doesn't have, such as `ws`. `packages/web/src/tooling.ts` lists them, and all three bundlers use that list.

## Environment variables

`APP_REACT_*` values come from `packages/web/.env*` or the shell, and are built into the JavaScript the browser downloads, so never put a secret in one. Every build and dev server first checks them against `packages/client-types/env-schema.ts`, and stops when one is missing, wrong or not in that file:

```
✖ must be "mock" or a URL such as https://api.example.com
  → at APP_REACT_KRAKEN_PROXY_URL
```

`packages/web/.env` holds the defaults of every build, and `.env.<BUILD_ENVIRONMENT>` what one environment changes, such as the title on staging. Your own values go in the `.local` files, which git ignores. Checks such as `pnpm check:page-split` set `BUILD_PROFILE`: those builds skip the `.local` files and get a fake backend address from `.env.profile`. Which files load when: [Add an env variable](template/env.md#which-env-files-load).

To add a variable, set it in the env file, then add it to `env-schema.ts`, to `packages/web/src/config/environment.ts`, and to `globalEnv` in `turbo.json`. After changing an env file, stop the dev server and start it again; pressing `r` in Vite keeps the old values. Why: [T0007-env-validated-at-build](template/decisions/T0007-env-validated-at-build.md).

## Fake data

`APP_REACT_KRAKEN_PROXY_URL="mock"` runs the app without the backend and without Kraken: candles, live data, sign-in and past trades are all made up. Any API key and secret sign in. No committed file sets it; try it with:

```bash
APP_REACT_KRAKEN_PROXY_URL=mock pnpm dev:app
```

The fakes are [MSW](https://mswjs.io) handlers in `packages/core/src/mocks/`. Each channel sends one snapshot and then stays silent, so prices don't move. `packages/web/src/app/optional-features.ts` starts them before the app renders, and a build without `"mock"` has none of their code. After updating MSW, run `pnpm --filter @repo/web msw:init`.

The E2E tests in `packages/e2e` use the same fakes, but answer from Playwright, on a build without them. A request or WebSocket to an address the fakes don't know fails the test. `APP_REACT_KRAKEN_PROXY_URL=mock pnpm e2e` tests the fakes inside the app instead.

## Error reporting

Off: no deployed build has Sentry's code. A build with `APP_REACT_SENTRY_DSN` set sends React's errors and page load times to that [Sentry](https://sentry.io) project, under the release `rookie-trader@<APP_REACT_VERSION>+<commit>`. How to turn it on: [Report errors to Sentry](template/error-reporting.md).

An error in a page shows an error screen under the header (`RouteError`); one outside the pages shows it in place of the whole app (`AppErrorBoundary`). "Try again" reloads the app on both.

## Checks on each pull request

| Workflow             | What it checks                                                                                                               |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `Verify: Code`       | Types, lint, unit tests, unused code, format and the workflows themselves                                                    |
| `Verify: Build`      | Builds each of the three apps twice, without and with error reporting, checks each build's size and runs the E2E tests on it |
| `Verify: Dev server` | Starts each app's dev server and opens Trade and History on it                                                               |
| `Verify: Mock`       | The fakes inside the app, when a pull request changes them                                                                   |

`Verify: Perf` runs every Monday and fails when Trade's main content takes more than 2.5 seconds to show. A `/capture-trace` comment on a pull request records a browser trace of it.

## Deploys

A push to `main` deploys to staging on AWS. Production, and Netlify, are started by hand from the Actions tab: [Deploy](template/deploy.md).

- An address with no file, such as `/history`, gets `index.html`, so a page opens directly and on reload. An address whose last part has a dot counts as a file. CloudFront does it in `infra/aws/templates/cloudfront-site.yaml`, Netlify in `infra/netlify/_redirects`.
- On AWS, files of earlier versions stay for 7 days, so a tab opened before a deploy can still load its pages. On Netlify such a tab shows the error screen, and "Try again" loads the new version.
- On AWS, the browser may only connect to the addresses in `connect-src`, in `cloudfront-site.yaml`. Add a new backend address there, and deploy the infrastructure before the app.

## Live data

Live data comes over Kraken's WebSocket v2 API through `ts-kraken`, as RxJS observables. The price chart is the exception: it polls Kraken's REST OHLC endpoint ([Requests](#requests)).

Each kind of data has one `watch…()` function in `core`, in its feature's `…-stream.ts` file (`account-streams.ts` for the account). It returns an observable of ready models, so any client can use it, and `web` reads it with one hook, `useStream`:

```ts
watchOrderBook('BTC/USD', 25).subscribe((book) => console.log(getSpread(book)));

const { data, loading, error } = useStream(
  useMemo(() => watchTicker(symbol), [symbol]),
);
```

- **Reconnects**: every stream is wrapped by `withReconnect` in `core`'s `kraken/kraken-ws-api.ts`. It resubscribes 3 seconds after the socket fails or closes, and logs a warning for each failure (and each subscribe, close and unsubscribe at `debug` level).
- **Snapshot, then updates**: the order book, instruments, balances and executions channels first send a full snapshot, then changes. The stream applies each change to the last state, and starts again from Kraken's new snapshot after a reconnect. For the order book, a quantity of 0 removes a price level.
- **Shared subscriptions**: subscribers to the same market data share one Kraken subscription, and a later one gets the latest value at once. Account streams are not shared: each `watchBalances` or `watchExecutions` call opens its own.
- **One market per stream**: `ts-kraken` passes the messages of every subscribed market to each subscriber, so the ticker and order book streams keep only their own market's.
- **Pair switch**: `useStream` drops the old stream's data when the stream changes, so the page never shows one pair's book under another's name.

## Requests

The candles and the total of past trades are plain requests, cached by [TanStack Query](https://tanstack.com/query/latest). Each is defined once in `core`, in its feature's `queries.ts`: what to request, how often, and the key it is cached under. Any client can use the definition; `web` reads it with `useQuery` in the feature's folder. Why: [T0037-query-definitions-in-core](template/decisions/T0037-query-definitions-in-core.md).

- **Candles** (`candleQueries.list`): the first request loads the newest 721 candles, and each refresh only the new ones. Refreshes stop while the browser tab is hidden, and one runs when it is shown again. If more than 721 candles were missed, the new ones replace the old ones, so the chart never has a hole.
- **Total of past trades** (`tradeHistoryQueries.count`): requested once per market and period, because the stored days are over and the total never changes.

The backend's replies to sign-in, `GET /ws-token` and `GET /trades/count`, and the session saved in the browser, are checked with Zod before they are used. A wrong reply shows an error such as "The server did not send a sign-in token.", and a wrong saved session is removed, so the user signs in again. Single trades and Kraken's messages are not checked: there are thousands of them, and a check on each may be slow.

A failed request is retried three times, over about 7 seconds, before the page shows that it failed. The chart keeps showing the error until a request succeeds or the user presses Retry. While the browser is offline, requests wait for the connection instead of failing.

Data stays cached for five minutes after the page stops showing it, so going back to a pair shows its candles at once and then refreshes them.

## Past trades

The History page reads `GET /trades` from the same backend as sign-in. The response has one JSON trade per line, and the page reads it while it is still arriving:

1. `core`'s `trade-history/json-lines.ts` reads the response in chunks. A chunk can end in the middle of a line, so the unfinished rest waits for the next chunk.
2. `core`'s `trade-history/trade-history-api.ts` checks for the last line, `{"done":true}`. Without it the response broke off, even if it looks complete, and the page shows an error.
3. `createTradeHistory`, in `core`'s `trade-history/trade-history.ts`, collects the trades, and `web` reads them with `useTradeHistory`. It requests 10,000 at a time, each request continuing after the time and id of the last trade, and the table asks for more 2,000 rows before the end. A jump requests the trades before and after that time in parallel. Earlier trades arrive newest first, so the ones next to the jump time show up at once. Their rows are reserved when the request starts and show "…" until the trade arrives, because adding rows above in many small steps would move the scroll position each time. Reserved rows that stay unused are removed at the start of the period. A new market or period aborts the requests, so trades of the old one never appear.

The total in the period comes from a separate request, `GET /trades/count` ([Requests](#requests)), so a slow count never delays the trades.

## Performance limits

The order book can send many updates per second. Every update is merged into the book, but `watchOrderBook` emits it at most twice per second, unless the client passes another `intervalMs`; 0 emits every update. The price chart keeps at most 1,000 candles (`MAX_CANDLES` in `core`'s `candles/candle-mapper.ts`). `createTradeHistory` updates its state at most ten times per second while trades arrive, unless the client passes another `intervalMs`, and the History table draws only the rows on the screen. It has no limit on the number of trades unless the client passes `maxTrades`; `web` passes 500,000 (`MAX_TRADES` in `features/trade-history/use-trade-history.ts`), because browsers limit the height of a scrolling area.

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

Tailwind v4, with one dark navy theme in `packages/ui/src/theme.css`.

- **Generic controls** (button, text field, select, tabs) are [shadcn/ui](https://ui.shadcn.com/docs) components in `packages/ui/src/shadcn/`, style `base-vega`. How to add one: [Style the app](template/styling.md#add-a-shadcn-component). `IconButton` and `TabBar` are built on them.
- **Trading components** (order book, chart, ticker, trades table, market selector) are our own, with variants written in `tailwind-variants`.
- **Colours** have our names, such as `surface` and `rise`, and shadcn's, such as `primary` and `muted-foreground`. shadcn's `accent` and `muted` are fills, not text colours.
- **Icons** come from [Lucide](https://lucide.dev/icons/) (`lucide-react`), except the GitHub mark.

## Pages

Pages are [TanStack Router](https://tanstack.com/router) files in `packages/web/src/routes/`; how to add one: [Add a route](template/routing.md).

| Address    | File          | What it opens                                                |
| ---------- | ------------- | ------------------------------------------------------------ |
| `/`        | `index.tsx`   | No page: redirects to the pair opened last, or to `/BTC-USD` |
| `/BTC-USD` | `$pair.tsx`   | Trade. Leaving it closes its subscriptions                   |
| `/history` | `history.tsx` | History, with its filter after `?`                           |

- **The address decides which pair is open.** Picking a market changes the address. The Trade page then puts the pair in the store of the selected pair, which the order book, chart and ticker read. `BTC/USD` is written `BTC-USD`, because a `/` would start a new part of the address.
- **The pair opened last is remembered per tab**, in `sessionStorage` (`rookie-trader-last-pair`). The Trade link on History and `/` lead to it, also after a reload.
- **Old links still work.** `/` redirects links from before the pages had addresses: `/?pair=BTC/USD` to `/BTC-USD`, and `/#/history?market=BTC/USD` to `/history?market=BTC/USD`.
- **Each page loads in its own file**, so opening Trade does not download History. `pnpm check:page-split` builds all three apps and fails when a page ends up in the files that load first. It finds the pages by their [test IDs](test-ids.md).
- **The web server must send `index.html` for an address without a file**, or reloading `/history` shows a 404 page. The dev and preview servers do.

Why: [T0015-file-based-routing](template/decisions/T0015-file-based-routing.md).
