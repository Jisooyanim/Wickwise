# Market data and libraries

| Field | Value |
|---|---|
| Verified on | 2026-12-13, from official docs, the npm and GitHub APIs, and live probes from this machine with Node v26.10.0 |
| Rule | Facts marked [S] are unverified until a verify task proves them |

## Binance spot public data

| # | Fact | Status |
|---|---|---|
| D1 | `GET /api/v3/klines`: weight 2; `limit` defaults to 500, maximum 1000, and anything above is silently cut to 1000; `startTime` and `endTime` are in ms; `endTime` includes a candle that opens exactly then | verified (live) |
| D2 | REST symbols are UPPERCASE; lowercase returns -1100. Intervals are case-sensitive: `1H` returns -1120 | verified (live) |
| D3 | A request with no time range returns the still-forming candle as its last row (its closeTime is in the future) | verified (live) |
| D4 | Row layout: `[openTime, o, h, l, c, v (strings), closeTime, quoteVol, trades, takerBuyBase, takerBuyQuote, ignore]`. Seen on 2026-12-17 from both REST hosts (D6): 12 columns; `openTime`, `closeTime` and `trades` are numbers, the rest strings (`scripts/verify/market-hosts.mts`, P0a-08.1) | verified (live, 2026-12-17) |
| D5 | REQUEST_WEIGHT limit is 6000/min per IP. 429 means back off; 418 is a ban of 2 minutes to 3 days. `Retry-After` is sent | verified (docs) |
| D6 | `data-api.binance.vision` is the public REST host; `wss://data-stream.binance.vision` is its WebSocket equivalent. On 2026-12-17, from this PC, `data-api.binance.vision` and `api.binance.com` each answered a two-candle BTCUSDT 1m `klines` request with 200 and two closed rows; the `x-mbx-used-weight-1m` header read 2 on the first request (`api.binance.com`) and 4 on the second (`data-api.binance.vision`), recorded as observed only. The WebSocket host held a stream for 90 s (`docs/ref/platform.md` PL7, PL8) | verified (docs; live, 2026-12-17) |
| D7 | WebSocket `/ws/<symbol>@kline_<interval>`: the symbol is **lowercase**; updates arrive every 2 s; `k.x` marks a closed candle | verified (docs) |
| D8 | WebSocket connections drop after 24 h, and a `serverShutdown` event warns before a planned disconnect; the server pings every 20 s and expects a pong within 1 min; max 5 inbound messages/s; max 1024 streams per connection; max 300 connection attempts per 5 min per IP | verified (docs, rechecked 2026-12-17) |
| D12 | Node's global `WebSocket` (undici; on by default since Node 22, stable since 22.4) answers server pings with a matching pong by itself, so no app code is needed | verified (undici source, 2026-12-17) |
| D13 | Binance's docs don't say the last REST kline row is the forming candle (D3 saw it live; developer-forum threads confirm). The app treats any row whose `closeTime` is not in the past as forming, so it is safe either way | verified (live + forum) |
| D14 | Spot order types: LIMIT, MARKET, STOP_LOSS, STOP_LOSS_LIMIT (the ticket's Stop Limit: a trigger places a limit order, and a trigger doesn't guarantee a fill), TAKE_PROFIT, TAKE_PROFIT_LIMIT, LIMIT_MAKER. TP/SL can be attached only to a limit order (OTO/OTOCO); OCO pairs a limit with a stop-limit. Filters: PRICE_FILTER (`tickSize`), LOT_SIZE (`stepSize`), NOTIONAL | verified (docs, 2026-12-17) |
| D9 | BTCUSDT history starts 2017-08-17 (1m, 1h, 1d) | verified (live) |
| D10 | Restricted regions (US and others) may get HTTP 451. From this machine `api.binance.com` and `data-api.binance.vision` both returned 200 (2026-12-17) | partly [S] (the 451 case is untested) |
| D11 | Spot VIP0 fee is 0.1% maker and taker | verified (docs) |

## Libraries and runtime

| # | Fact | Status |
|---|---|---|
| L1 | `lightweight-charts` 5.4.0 (Apache-2.0: the `LICENSE` file and `package.json` in the npm package). The package's README requires the "attribution notice" from the NOTICE file and a link to <https://www.tradingview.com/> on a page of the app (About screen). The npm package ships **no NOTICE file**, so P1 must take it from the library's repository. Series are added with `addSeries(Type, opts, paneIndex)`; `moveToPane` creates a pane; markers come from `createSeriesMarkers`. Time is UTC in **seconds**. `layout.attributionLogo` must stay on, or another TradingView link must be shown. The logo injects a style that `style-src 'self'` blocks (`docs/ref/platform.md` PL9, PL10; DEC-54, Proposed) | verified (package files and local run, 2026-12-17; `moveToPane` and the seconds unit: docs) |
| L2 | `node:sqlite` in v26.10 is a release candidate and needs no flag. Use `DatabaseSync` (renamed `Database` from v26.11 on). JS numbers are stored as REAL unless the column type is INTEGER. Turn on WAL explicitly. `node:sqlite` also works in Electron 45.8.1 (Node 24.24.0), unpackaged and packaged, with no flag (`docs/ref/platform.md` PL2 to PL4) | verified (local) |
| L3 | **Historical** (applied to the web-app stack, DEC-05, superseded by DEC-24; electron-vite compiles TypeScript, so these limits don't apply). Node 26 strips TypeScript types by default. `enum`, namespaces, parameter properties and decorators are rejected; relative imports need `.ts`; type-only imports need `import type`; `tsconfig` is ignored; `.tsx` is not supported; there is no type checking | verified (local) |
| L4 | `technicalindicators` 3.1.0 has not been updated since 2020. Its MACD is SMA-based by default and its RSI is rounded to 2 decimals. **Not used** | verified (source) |
| L5 | `trading-signals` 8.4.1 (maintained, ESM) is used only as a test oracle. From its source: EMA seeded with the **first price** (not an SMA), so EMA and MACD differ from ours in early candles; RSI and ATR use Wilder smoothing seeded with an SMA, not rounded; Bollinger uses the population standard deviation; MACD takes its short, long and signal averages as instances (pass EMA instances) and returns a `signal` value from its first MACD value. The cross-check therefore compares only candles 1500 onward of a 2000-candle fixture. TradingView's own EMA seeding is still [S] | verified (8.4.1 source, 2026-12-17; rechecked against the installed package, 2026-12-18) |
| L6 | Stocks later: Alpaca's free key gives the IEX feed live, 200 calls/min and history back to 2016 | verified (docs) |
