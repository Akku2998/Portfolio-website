export type Holding = {
  id: string;
  particulars: string;
  sector: string;
  purchasePrice: number;
  quantity: number;
  exchange: "NSE" | "BSE";
  symbol: string;
  googleFinanceSymbol: string;
};

export type MarketQuote = {
  cmp: number;
  peRatio: number;
  latestEarnings: string;
  source: "mock" | "live" | "partial";
  updatedAt: string;
};

export type PortfolioRow = Holding & {
  investment: number;
  portfolioPercent: number;
  cmp: number;
  presentValue: number;
  gainLoss: number;
  peRatio: number;
  latestEarnings: string;
};

export type SectorSummary = {
  sector: string;
  totalInvestment: number;
  totalPresentValue: number;
  gainLoss: number;
};

export type PortfolioResponse = {
  rows: PortfolioRow[];
  sectors: SectorSummary[];
  totals: SectorSummary;
  source: "mock" | "live" | "partial";
  updatedAt: string;
};
