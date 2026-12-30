# Features

What each part of the page shows and where its data comes from. For how the code is organized, see [Architecture](architecture.md).

The header links to two pages: **Trade**, which opens first, and **History**. An address that matches no page shows "Page not found".

## Trade

| Area                | Shows                         | Kraken source                  | Sign-in |
| ------------------- | ----------------------------- | ------------------------------ | ------- |
| Market selector     | All tradeable pairs           | WebSocket `instrument`         | No      |
| Ticker              | Latest price and 24h stats    | WebSocket `ticker`             | No      |
| Order book          | Best bids and asks with depth | WebSocket `book`               | No      |
| Price chart         | Candlesticks and volume       | REST `OHLC`                    | No      |
| System status       | Kraken's trading engine state | WebSocket `status`             | No      |
| Footer: Balances    | Balance per asset             | Private WebSocket `balances`   | Yes     |
| Footer: Open orders | Your working orders           | Private WebSocket `executions` | Yes     |
| Footer: Trades      | Your recent fills             | Private WebSocket `executions` | Yes     |

Placing and cancelling orders is not built yet.

## Market selector

In the bar under the header, left of the ticker (above it on phones). Lists every pair Kraken reports as tradeable, with a leverage badge (for example `5x`) on pairs that allow margin.

- Tabs: **Favorites**, **All**, **Spot**, **Margin**. Favorites are saved in the browser.
- The selected pair is the address of the page, such as `/BTC-USD`, so links and Back work. With no pair in the address, the app opens the pair opened last in this tab, or BTC/USD. With an unknown one, it opens BTC/USD. Old links with `?pair=BTC/USD` still work.

| Key     | Action                   |
| ------- | ------------------------ |
| `/`     | Open the market selector |
| `↑` `↓` | Move through markets     |
| `Enter` | Select market            |
| `Esc`   | Close popup              |

The keyboard icon in the header lists these shortcuts.

## Ticker

Right of the market selector: last price, 24h change, best bid and ask with their quantities, 24h high, low and volume. While a new pair loads, the previous pair's values stay visible.

## Order book

Left panel. Asks on top, the spread (absolute and percent) in the middle, bids below. Each row shows price, amount and cumulative total; a bar behind the row shows cumulative depth. The app subscribes to 25 levels per side and shows as many as fit the panel.

## Price chart

Right panel. Candlesticks with a volume histogram underneath, from Kraken's REST OHLC endpoint.

- Intervals: 1m, 5m, 15m, 1h, 4h, 1d, 1w.
- Refreshes every quarter of the candle length, between 10 seconds and 5 minutes. Refreshes fetch only new candles. They stop while the browser tab is hidden, and the chart catches up when you return.
- A failed request is retried three times, over about 7 seconds, before the chart shows the error.
- Opens on the most recent 100 candles; scroll or zoom for older ones.

## System status

A dot in the header, coloured by Kraken's current status. Click it for a legend:

| Status        | Meaning                                                     |
| ------------- | ----------------------------------------------------------- |
| `online`      | Trading works normally.                                     |
| `post_only`   | Only limit orders that wait in the order book are accepted. |
| `limit_only`  | Only limit orders are accepted.                             |
| `cancel_only` | Existing orders can be cancelled; no new orders.            |
| `maintenance` | Kraken is down for maintenance; no trading.                 |
| `offline`     | Your device is offline; data is not updating.               |

## Sign-in and account footer

The header's login button opens a dialog asking for a Kraken API key and secret. See [Architecture: Sign-in](architecture.md#sign-in) for where the key goes.

Once signed in, the footer at the bottom of the page has three tabs:

| Tab         | Columns                                                |
| ----------- | ------------------------------------------------------ |
| Balances    | Asset, Balance                                         |
| Open orders | Time, Market, Side, Type, Price, Amount, Filled        |
| Trades      | Time, Market, Side, Price, Amount, Cost, Fee (last 50) |

All three update live. Signed out, the footer shows a sign-in prompt.

## History

The trades of a market and period, oldest first. They come from the `rookie-api` backend, which reads them from ClickHouse, in pieces of 10,000 while you scroll.

- Markets: BTC/USD, ETH/USD and SOL/USD.
- Period: any days from 1 January to 30 September 2026, in UTC. Both the first and the last day are included. A new period loads half a second after the last change, so a half-typed day loads nothing.
- The choice is kept in the URL, such as `/history?market=BTC/USD&from=2026-03-01&to=2026-03-31`, so links, reload and Back work. Old links that start with `/#/history` still work. Without a valid period, the page opens the whole period at noon on 30 September, with earlier trades above and later ones below. Without a valid market, it opens BTC/USD. The link in the header opens the pair selected on the Trade page, when History has that pair.
- Columns: row number, Side, Price, Amount, Type, Time (UTC).
- The line above the table shows three figures: **Loaded**, **Total** (in the period) and **Latency** (from the request to the first trade received), such as `20,000`, `17,358,731` and `0.45 s`. They stay in place while trades load: only the numbers change. A grey bar stands for a figure that has not arrived, and `–` for one that failed. The total loads separately, and is requested three more times if it fails. A jump or a new market or period measures the time again. At the right, the line says “Loading…” while more trades arrive, when all trades are loaded, or that 500,000 is reached.
- The first request after a quiet period can take over 20 seconds, because the database has to wake up. The page says so after 3 seconds.
- If loading breaks off, the trades that arrived stay and **Retry** loads only the missing ones, and the total if it failed too.
- The list stops at 500,000 trades. To see others, jump to another time.
- **Jump to** a date and time restarts the list there. Row 1, highlighted, is the first trade from that time on, with three earlier trades above it. Scrolling up shows more earlier trades, numbered 0, -1, -2 and so on. Those still loading are shown as "…". The time is kept in the URL too, as `at=2026-03-15T14:00`, and an empty date goes back to the start of the period. Until you jump, the fields suggest noon on the last day of the period.
