# Technical Document

## Approach

The app is split into three simple layers:

1. Data model: `Holding`, `MarketQuote`, `PortfolioRow`, and `SectorSummary` types describe the shape of the portfolio.
2. Backend route: `/api/portfolio` fetches market quotes, calculates portfolio values, and returns JSON to the frontend.
3. Frontend dashboard: the React component fetches the backend response, refreshes every 15 seconds, and renders the table and sector summaries.

## API Strategy

The assignment mentions Yahoo Finance for CMP and Google Finance for P/E ratio and earnings. Both sources have limitations because they do not provide reliable official public APIs for this complete use case. The implementation therefore keeps provider logic in `lib/market-data.ts` on the backend.

Current integration:

- Yahoo CMP: fetched with the unofficial `yahoo-finance2` package using symbols such as `TCS.NS`.
- Google fundamentals: fetched from the Google Finance quote page using symbols such as `TCS:NSE`, then parsed for P/E ratio and earnings text.
- Fallback values: used per holding when either provider is blocked, changes markup, or returns incomplete data.

Provider calls should stay on the backend so API keys, scraping logic, and rate-limit handling are not exposed in browser code.

## Caching and Rate Limits

The adapter caches the entire quote set for 60 seconds. The frontend refreshes every 15 seconds, but most refreshes within that window reuse cached provider data. This prevents unnecessary repeated Yahoo/Google calls.

The response source can be:

- `live` - Yahoo and Google both responded.
- `partial` - one provider responded and the other used fallback data.
- `mock` - both providers failed and fallback data was used.

## Error Handling

The API route wraps quote fetching in a try/catch block and returns a clear error message with HTTP status `500` when data cannot be refreshed. The client shows that error without breaking the dashboard UI.

## Calculations

For each stock:

- Investment = purchase price x quantity
- Portfolio percent = investment / total investment x 100
- Present value = CMP x quantity
- Gain/Loss = present value - investment

Sector summaries add investment, present value, and gain/loss for all rows in the same sector.

## Improvements

- Add unit tests for `buildPortfolio`.
- Add a chart for sector allocation.
- Add CSV or Excel import for holdings.
- Add stale-data and provider-status badges.
- Replace Google scraping with a paid fundamentals API if production reliability is required.
