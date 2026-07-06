import YahooFinance from "yahoo-finance2";
import type { Holding, MarketQuote } from "./types";

type CachedQuotes = {
  expiresAt: number;
  quotes: Record<string, MarketQuote>;
};

type GoogleFinanceData = {
  peRatio?: number;
  latestEarnings?: string;
};

// Reduced to 5 seconds for live data updates (frontend refreshes every 15 seconds)
const cacheTtlMs = 5_000;
const yahooFinance = new YahooFinance({
  suppressNotices: ["yahooSurvey"],
});
let quoteCache: CachedQuotes | null = null;

const fallbackQuotes: Record<string, Omit<MarketQuote, "updatedAt">> = {
  "HDFCBANK.NS": {
    cmp: 1714.4,
    peRatio: 19.8,
    latestEarnings: "Q4 FY25 EPS 23.1",
    source: "mock",
  },
  "ICICIBANK.NS": {
    cmp: 1142.25,
    peRatio: 18.5,
    latestEarnings: "Q4 FY25 EPS 19.4",
    source: "mock",
  },
  "TCS.NS": {
    cmp: 3920.8,
    peRatio: 30.2,
    latestEarnings: "Q4 FY25 EPS 34.6",
    source: "mock",
  },
  "INFY.NS": {
    cmp: 1468.15,
    peRatio: 24.7,
    latestEarnings: "Q4 FY25 EPS 16.9",
    source: "mock",
  },
  "RELIANCE.NS": {
    cmp: 2864.5,
    peRatio: 28.4,
    latestEarnings: "Q4 FY25 EPS 29.8",
    source: "mock",
  },
  "ASIANPAINT.NS": {
    cmp: 2988.6,
    peRatio: 52.3,
    latestEarnings: "Q4 FY25 EPS 22.5",
    source: "mock",
  },
};

function htmlToText(html: string) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, "\n")
    .replace(/&nbsp;|&#160;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#8377;/g, "₹")
    .replace(/\s+\n/g, "\n")
    .replace(/\n\s+/g, "\n")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

function readNextLine(lines: string[], label: string) {
  const index = lines.findIndex(
    (line) => line.toLowerCase() === label.toLowerCase(),
  );
  return index >= 0 ? lines[index + 1] : undefined;
}

function parseNumber(value: string | undefined) {
  if (!value || value === "-") {
    return undefined;
  }

  const match = value.replace(/,/g, "").match(/-?\d+(\.\d+)?/);
  return match ? Number(match[0]) : undefined;
}

function parseLatestEarnings(lines: string[]) {
  const earningsPerShareIndex = lines.findIndex(
    (line) => line.toLowerCase() === "earnings per share",
  );
  const earningsPerShareValues: string[] = [];

  if (earningsPerShareIndex >= 0) {
    for (const line of lines.slice(earningsPerShareIndex + 1)) {
      if (parseNumber(line) === undefined) {
        break;
      }

      earningsPerShareValues.push(line);
    }
  }

  const latestActualEps = earningsPerShareValues.at(-1);

  if (latestActualEps) {
    return `Latest EPS ${latestActualEps}`;
  }

  const fiscalPeriod = readNextLine(lines, "Fiscal period");
  const epsEstimateLabelIndex = lines.findIndex((line) =>
    line.startsWith("EPS / Est."),
  );

  if (epsEstimateLabelIndex >= 0) {
    const epsEstimate = lines[epsEstimateLabelIndex + 1];
    const hasEstimate =
      epsEstimate &&
      epsEstimate.replace(/\s/g, "") !== "-" &&
      epsEstimate.trim() !== "- / -";
    return [fiscalPeriod, hasEstimate ? `EPS / Est. ${epsEstimate}` : undefined]
      .filter(Boolean)
      .join(" - ");
  }

  const eps = readNextLine(lines, "EPS");
  return eps ? `EPS ${eps}` : undefined;
}

async function fetchYahooCmp(symbol: string) {
  const quote = await yahooFinance.quote(symbol);
  return typeof quote.regularMarketPrice === "number"
    ? quote.regularMarketPrice
    : undefined;
}

async function fetchGoogleFinanceData(
  googleFinanceSymbol: string,
): Promise<GoogleFinanceData> {
  const url = `https://www.google.com/finance/quote/${encodeURIComponent(googleFinanceSymbol)}?hl=en`;
  const response = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 PortfolioDashboard/1.0",
    },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Google Finance returned ${response.status}`);
  }

  const text = htmlToText(await response.text());
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  const peRatio = parseNumber(readNextLine(lines, "P/E ratio"));
  const latestEarnings = parseLatestEarnings(lines);

  return {
    peRatio,
    latestEarnings,
  };
}

async function getLiveQuote(
  holding: Holding,
  updatedAt: string,
): Promise<MarketQuote> {
  const fallback = fallbackQuotes[holding.symbol];

  const [cmpResult, googleResult] = await Promise.allSettled([
    fetchYahooCmp(holding.symbol),
    fetchGoogleFinanceData(holding.googleFinanceSymbol),
  ]);

  const cmp =
    cmpResult.status === "fulfilled" && typeof cmpResult.value === "number"
      ? cmpResult.value
      : fallback.cmp;
  const googleData =
    googleResult.status === "fulfilled" ? googleResult.value : {};
  const peRatio = googleData.peRatio ?? fallback.peRatio;
  const latestEarnings = googleData.latestEarnings ?? fallback.latestEarnings;
  const isLive =
    cmpResult.status === "fulfilled" && googleResult.status === "fulfilled";
  const isMock =
    cmpResult.status === "rejected" && googleResult.status === "rejected";

  return {
    cmp: Number(cmp.toFixed(2)),
    peRatio,
    latestEarnings,
    source: isLive ? "live" : isMock ? "mock" : "partial",
    updatedAt,
  };
}

export async function getMarketQuotes(
  holdings: Holding[],
  forceFresh: boolean = false,
) {
  const now = Date.now();

  // Skip cache if forceFresh is true (for manual refresh)
  if (!forceFresh && quoteCache && quoteCache.expiresAt > now) {
    return quoteCache.quotes;
  }

  const updatedAt = new Date(now).toISOString();
  const quoteEntries = await Promise.all(
    holdings.map(
      async (holding) =>
        [holding.symbol, await getLiveQuote(holding, updatedAt)] as const,
    ),
  );
  const quotes = Object.fromEntries(quoteEntries);

  quoteCache = {
    expiresAt: now + cacheTtlMs,
    quotes,
  };

  return quotes;
}
