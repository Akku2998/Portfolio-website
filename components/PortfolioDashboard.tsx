"use client";

import { useEffect, useMemo, useState } from "react";
import type {
  PortfolioResponse,
  PortfolioRow,
  SectorSummary,
} from "@/lib/types";

const refreshSeconds = 15;

const moneyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 2,
});

function formatMoney(value: number) {
  return moneyFormatter.format(value);
}

function formatNumber(value: number) {
  return numberFormatter.format(value);
}

function GainLoss({ value }: { value: number }) {
  const isGain = value >= 0;

  return (
    <span
      className={
        isGain ? "font-semibold text-positive" : "font-semibold text-negative"
      }
    >
      {isGain ? "+" : ""}
      {formatMoney(value)}
    </span>
  );
}

function SummaryCard({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "gain" | "loss";
}) {
  const toneClass =
    tone === "gain"
      ? "text-positive"
      : tone === "loss"
        ? "text-negative"
        : "text-ink";

  return (
    <div className="rounded-lg border border-line bg-white p-4 shadow-panel">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
        {label}
      </p>
      <p className={`mt-2 text-xl font-bold ${toneClass}`}>{value}</p>
    </div>
  );
}

function SectorSummaryTable({ sectors }: { sectors: SectorSummary[] }) {
  return (
    <section className="mt-6">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-bold">Sector Summary</h2>
      </div>
      <div className="overflow-hidden rounded-lg border border-line bg-white shadow-panel">
        <table className="w-full min-w-[720px] border-collapse text-sm">
          <thead className="bg-slate-100 text-left text-xs uppercase tracking-wide text-slate-600">
            <tr>
              <th className="px-4 py-3">Sector</th>
              <th className="px-4 py-3 text-right">Investment</th>
              <th className="px-4 py-3 text-right">Present Value</th>
              <th className="px-4 py-3 text-right">Gain/Loss</th>
            </tr>
          </thead>
          <tbody>
            {sectors.map((sector) => (
              <tr key={sector.sector} className="border-t border-line">
                <td className="px-4 py-3 font-medium">{sector.sector}</td>
                <td className="px-4 py-3 text-right">
                  {formatMoney(sector.totalInvestment)}
                </td>
                <td className="px-4 py-3 text-right">
                  {formatMoney(sector.totalPresentValue)}
                </td>
                <td className="px-4 py-3 text-right">
                  <GainLoss value={sector.gainLoss} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function PortfolioTable({ rows }: { rows: PortfolioRow[] }) {
  return (
    <section className="mt-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold">Holdings</h2>
        <span className="rounded-full border border-line bg-white px-3 py-1 text-xs font-semibold text-slate-600">
          {rows.length} stocks
        </span>
      </div>
      <div className="overflow-x-auto rounded-lg border border-line bg-white shadow-panel">
        <table className="w-full min-w-[1180px] border-collapse text-sm">
          <thead className="bg-slate-100 text-left text-xs uppercase tracking-wide text-slate-600">
            <tr>
              <th className="px-4 py-3">Particulars</th>
              <th className="px-4 py-3">Sector</th>
              <th className="px-4 py-3 text-right">Purchase Price</th>
              <th className="px-4 py-3 text-right">Qty</th>
              <th className="px-4 py-3 text-right">Investment</th>
              <th className="px-4 py-3 text-right">Portfolio %</th>
              <th className="px-4 py-3">NSE/BSE</th>
              <th className="px-4 py-3 text-right">CMP</th>
              <th className="px-4 py-3 text-right">Present Value</th>
              <th className="px-4 py-3 text-right">Gain/Loss</th>
              <th className="px-4 py-3 text-right">P/E</th>
              <th className="px-4 py-3">Latest Earnings</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={row.id}
                className="border-t border-line hover:bg-slate-50"
              >
                <td className="px-4 py-3">
                  <div className="font-semibold">{row.particulars}</div>
                  <div className="text-xs text-slate-500">{row.symbol}</div>
                </td>
                <td className="px-4 py-3">{row.sector}</td>
                <td className="px-4 py-3 text-right">
                  {formatMoney(row.purchasePrice)}
                </td>
                <td className="px-4 py-3 text-right">{row.quantity}</td>
                <td className="px-4 py-3 text-right">
                  {formatMoney(row.investment)}
                </td>
                <td className="px-4 py-3 text-right">
                  {formatNumber(row.portfolioPercent)}%
                </td>
                <td className="px-4 py-3">{row.exchange}</td>
                <td className="px-4 py-3 text-right font-semibold">
                  {formatMoney(row.cmp)}
                </td>
                <td className="px-4 py-3 text-right">
                  {formatMoney(row.presentValue)}
                </td>
                <td className="px-4 py-3 text-right">
                  <GainLoss value={row.gainLoss} />
                </td>
                <td className="px-4 py-3 text-right">
                  {formatNumber(row.peRatio)}
                </td>
                <td className="px-4 py-3">{row.latestEarnings}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function PortfolioDashboard() {
  const [portfolio, setPortfolio] = useState<PortfolioResponse | null>(null);
  const [error, setError] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);

  async function loadPortfolio(forceFresh: boolean = false) {
    setIsRefreshing(true);
    setError("");

    try {
      // Add timestamp to force fresh request and bypass browser cache
      const timestamp = new Date().getTime();
      const url = `/api/portfolio?t=${timestamp}${forceFresh ? "&forceFresh=true" : ""}`;
      const response = await fetch(url, {
        cache: "no-store",
        headers: {
          "Cache-Control": "no-cache, no-store, must-revalidate",
        },
      });

      if (!response.ok) {
        throw new Error("Portfolio API returned an error");
      }

      const data = (await response.json()) as PortfolioResponse;
      setPortfolio(data);
      setLastRefresh(new Date(data.updatedAt));
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Something went wrong",
      );
    } finally {
      setIsRefreshing(false);
    }
  }

  useEffect(() => {
    loadPortfolio();
    const timer = window.setInterval(loadPortfolio, refreshSeconds * 1000);

    return () => window.clearInterval(timer);
  }, []);

  const gainTone = useMemo(() => {
    if (!portfolio) {
      return undefined;
    }

    return portfolio.totals.gainLoss >= 0 ? "gain" : "loss";
  }, [portfolio]);

  return (
    <main className="min-h-screen bg-paper">
      <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-4 border-b border-line pb-5 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">
              Dynamic Portfolio
            </p>
            <h1 className="mt-1 text-3xl font-bold text-ink">
              Portfolio Dashboard
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-full border border-line bg-white px-3 py-2 text-sm text-slate-600">
              Refresh: {refreshSeconds}s
            </span>
            <button
              className="rounded-md bg-ink px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={isRefreshing}
              onClick={() => loadPortfolio(true)}
              type="button"
            >
              {isRefreshing ? "Refreshing" : "Refresh"}
            </button>
          </div>
        </header>

        {error ? (
          <div className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-negative">
            {error}
          </div>
        ) : null}

        {portfolio ? (
          <>
            <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <SummaryCard
                label="Investment"
                value={formatMoney(portfolio.totals.totalInvestment)}
              />
              <SummaryCard
                label="Present Value"
                value={formatMoney(portfolio.totals.totalPresentValue)}
              />
              <SummaryCard
                label="Total Gain/Loss"
                value={formatMoney(portfolio.totals.gainLoss)}
                tone={gainTone}
              />
              <SummaryCard
                label="Last Updated"
                value={
                  lastRefresh ? lastRefresh.toLocaleTimeString("en-IN") : "-"
                }
              />
            </section>

            <PortfolioTable rows={portfolio.rows} />
            <SectorSummaryTable sectors={portfolio.sectors} />

            <footer className="mt-6 rounded-lg border border-line bg-white p-4 text-sm text-slate-600">
              Data source: {portfolio.source}. CMP updates every 15 seconds with
              5-second server cache for live data. Yahoo CMP and Google Finance
              fundamentals are fetched server-side. Click "Refresh" button to
              force fresh data bypass. Partial/mock status means one or more
              providers failed and fallback values were used.
            </footer>
          </>
        ) : (
          <div className="mt-8 rounded-lg border border-line bg-white p-8 text-center text-slate-600 shadow-panel">
            Loading portfolio data
          </div>
        )}
      </div>
    </main>
  );
}
