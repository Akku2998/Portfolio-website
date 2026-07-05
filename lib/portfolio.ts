import type { Holding, MarketQuote, PortfolioResponse, PortfolioRow, SectorSummary } from "./types";

export function buildPortfolio(holdings: Holding[], quotes: Record<string, MarketQuote>): PortfolioResponse {
  const totalInvestment = holdings.reduce((sum, holding) => {
    return sum + holding.purchasePrice * holding.quantity;
  }, 0);

  const rows = holdings.map<PortfolioRow>((holding) => {
    const quote = quotes[holding.symbol];
    const investment = holding.purchasePrice * holding.quantity;
    const presentValue = quote.cmp * holding.quantity;

    return {
      ...holding,
      investment,
      portfolioPercent: totalInvestment === 0 ? 0 : (investment / totalInvestment) * 100,
      cmp: quote.cmp,
      presentValue,
      gainLoss: presentValue - investment,
      peRatio: quote.peRatio,
      latestEarnings: quote.latestEarnings
    };
  });

  const sectors = Object.values(
    rows.reduce<Record<string, SectorSummary>>((groups, row) => {
      groups[row.sector] ??= {
        sector: row.sector,
        totalInvestment: 0,
        totalPresentValue: 0,
        gainLoss: 0
      };

      groups[row.sector].totalInvestment += row.investment;
      groups[row.sector].totalPresentValue += row.presentValue;
      groups[row.sector].gainLoss += row.gainLoss;
      return groups;
    }, {})
  );

  const totals = sectors.reduce<SectorSummary>(
    (sum, sector) => ({
      sector: "All sectors",
      totalInvestment: sum.totalInvestment + sector.totalInvestment,
      totalPresentValue: sum.totalPresentValue + sector.totalPresentValue,
      gainLoss: sum.gainLoss + sector.gainLoss
    }),
    {
      sector: "All sectors",
      totalInvestment: 0,
      totalPresentValue: 0,
      gainLoss: 0
    }
  );

  return {
    rows,
    sectors,
    totals,
    source: rows.every((row) => quotes[row.symbol].source === "live")
      ? "live"
      : rows.every((row) => quotes[row.symbol].source === "mock")
        ? "mock"
        : "partial",
    updatedAt: new Date().toISOString()
  };
}
