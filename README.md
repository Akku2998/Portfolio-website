# Portfolio Dashboard

Basic implementation of the case-study requirement: a dynamic portfolio dashboard using Next.js, React, TypeScript, Tailwind CSS, and a Node/Next API route.

## Features

- Portfolio table with purchase price, quantity, investment, portfolio weight, CMP, present value, gain/loss, P/E ratio, and latest earnings.
- Automatic refresh every 15 seconds.
- Manual refresh button.
- Green/red gain-loss indicators.
- Sector-level summary table.
- Server-side Yahoo Finance CMP fetching through `yahoo-finance2`.
- Server-side Google Finance scraping for P/E ratio and latest earnings.
- 60-second market-data cache plus fallback values if a provider fails.
- Graceful error state when the API request fails.

## Run Locally

```bash
pnpm install
pnpm run dev
```

Open `http://localhost:3000`.

If you prefer npm, `npm install` and `npm run dev` work too.

## Project Structure

- `app/api/portfolio/route.ts` - backend endpoint that builds the dashboard response.
- `lib/holdings.ts` - sample portfolio holdings.
- `lib/market-data.ts` - Yahoo/Google provider adapter, cache, parser, and fallback values.
- `lib/portfolio.ts` - investment, present value, gain/loss, and sector calculations.
- `components/PortfolioDashboard.tsx` - client-side dashboard UI and refresh logic.

## Notes

Yahoo Finance and Google Finance do not offer stable official public APIs for all requested data. This project keeps all provider calls on the backend, normalizes results into the `MarketQuote` type, caches responses for 60 seconds, and reports the source as:

- `live` - Yahoo and Google both responded.
- `partial` - one provider responded and the other used fallback values.
- `mock` - both providers failed and fallback values were used.
